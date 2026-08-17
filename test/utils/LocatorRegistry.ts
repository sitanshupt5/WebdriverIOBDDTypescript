import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';
import {WaitProfile} from './WaitProfile.js';


export interface LocatorCandidate {
    strategy: string;
    selector: string;
}


export interface LocatorMeta {
    locator: LocatorCandidate[];
    waitProfile: WaitProfile;
    pageLoadCheck: boolean;
}


export interface PageMeta {
    pageUrl?: string;
    pageTitle?: string;
    urlRegex?: string;
    pageHeader?: string;
    locators: Record<string, LocatorMeta>;
}


type RawYamlObject = Record<string, unknown>;


export class LocatorException extends Error {

    constructor(message: string) {
        super(message);
        this.name = 'LocatorException';
    }
}


export class LocatorRegistry {

    private static readonly supportedStrategies = new Set(['xpath', 'css', 'id', 'name', 'class', 'tag', 'link', 'plink']);

    private static pages: Map<string, PageMeta> = new Map();


    /**
     * Scans all YAML files under test/pages and loads
     * the page definitions into memory.
     */
    static scanAll(pagesDirectory: string = path.join(process.cwd(), 'test', 'pages')): void {

        if (!fs.existsSync(pagesDirectory)) {
            throw new LocatorException(`Pages directory not found: ${pagesDirectory}`);
        }

        this.pages.clear();
        const files = fs
            .readdirSync(pagesDirectory)
            .filter(file => file.endsWith('.yml') || file.endsWith('.yaml'));

        for (const file of files) {
            const fullPath = path.join(pagesDirectory, file);
            this.loadPageFile(fullPath);
        }

        if (this.pages.size === 0) {
            throw new LocatorException(`No page definitions found in: ${pagesDirectory}`);
        }
    }


    /**
     * Loads one page YAML file.
     */
    private static loadPageFile(filePath: string): void {

        let rawData: unknown;

        try {
            const contents = fs.readFileSync(filePath, 'utf8');
            rawData = yaml.load(contents);
        } catch (error) {
            throw new LocatorException(`Failed to read page file '${filePath}'. ` + `${error instanceof Error ? error.message : String(error)}`);
        }

        if (rawData === null || typeof rawData !== 'object' || Array.isArray(rawData)) {
            throw new LocatorException(`Top-level of page file must be a mapping: ${filePath}`);
        }

        const pages = rawData as RawYamlObject;

        for (const [pageName, pageValue] of Object.entries(pages)) {

            if (pageValue === null || typeof pageValue !== 'object' || Array.isArray(pageValue)) {
                throw new LocatorException(`Page '${pageName}' must be a mapping in: ${filePath}`);
            }

            const pageObject = pageValue as RawYamlObject;
            const pageMeta = this.parsePageMeta(pageName, pageObject, filePath);

            if (this.pages.has(pageName)) {
                throw new LocatorException(`Duplicate page definition '${pageName}' found while loading: ${filePath}`);
            }

            this.pages.set(pageName, pageMeta);
        }
    }


    /**
     * Converts raw YAML page content into PageMeta.
     */
    private static parsePageMeta(pageName: string, pageObject: RawYamlObject, filePath: string): PageMeta {

        const rawLocators = pageObject['locators'];

        if (rawLocators === null || typeof rawLocators !== 'object' || Array.isArray(rawLocators)) {
            throw new LocatorException(`Page '${pageName}' does not contain a valid 'locators' mapping in: ${filePath}`);
        }

        const locatorMap: Record<string, LocatorMeta> = {};

        for (const [locatorName, locatorValue] of Object.entries(rawLocators as RawYamlObject)) {

            if (locatorValue === null || typeof locatorValue !== 'object' || Array.isArray(locatorValue)) {
                throw new LocatorException(`Locator '${locatorName}' on page '${pageName}' must be a mapping.`);
            }

            const locatorObject = locatorValue as RawYamlObject;
            const rawCandidates = locatorObject['locator'];

            if (!Array.isArray(rawCandidates)) {
                throw new LocatorException(`Locator '${locatorName}' on page '${pageName}' must contain a locator list.`);
            }

            const candidates = rawCandidates.map(candidate => {
                if (typeof candidate !== 'string') {
                    throw new LocatorException(`Locator '${locatorName}' on page '${pageName}' contains a non-string locator value.`);
                }
                return this.parseLocatorLine(candidate);
            });

            const waitProfile = this.parseWaitProfile(locatorObject['wait_profile'], pageName, locatorName);

            const pageLoadCheck = locatorObject['page_load_check'] === true;

            locatorMap[locatorName] = {
                locator: candidates, waitProfile, pageLoadCheck
            };
        }

        const pageMeta: PageMeta = {
            locators: locatorMap
        };

        if (typeof pageObject['page_url'] === 'string') {
            pageMeta.pageUrl = pageObject['page_url'];
        }
        if (typeof pageObject['page_title'] === 'string') {
            pageMeta.pageTitle = pageObject['page_title'];
        }
        if (typeof pageObject['url_regex'] === 'string') {
            pageMeta.urlRegex = pageObject['url_regex'];
        }
        if (typeof pageObject['page_header'] === 'string') {
            pageMeta.pageHeader = pageObject['page_header'];
        }

        return pageMeta;
    }


    /**
     * Parses:
     *
     * xpath, //input[@name='username']
     *
     * into:
     *
     * {
     *   strategy: 'xpath',
     *   selector: "//input[@name='username']"
     * }
     */
    static parseLocatorLine(locatorLine: string): LocatorCandidate {

        const separatorIndex = locatorLine.indexOf(',');

        if (separatorIndex === -1) {
            throw new LocatorException(`Invalid locator '${locatorLine}'. Expected '<strategy>, <selector>'.`);
        }

        const strategy = locatorLine
            .substring(0, separatorIndex)
            .trim()
            .toLowerCase();

        const selector = locatorLine
            .substring(separatorIndex + 1)
            .trim();

        if (!strategy) {
            throw new LocatorException(`Locator strategy is empty in '${locatorLine}'.`);
        }
        if (!selector) {
            throw new LocatorException(`Locator selector is empty in '${locatorLine}'.`);
        }
        if (!this.supportedStrategies.has(strategy)) {
            throw new LocatorException(`Unsupported locator strategy '${strategy}' in '${locatorLine}'.`);
        }
        return {
            strategy, selector
        };
    }

    private static parseWaitProfile(value: unknown, pageName: string, locatorName: string): WaitProfile {

        if (value === undefined || value === null) {
            return WaitProfile.NORMAL;
        }

        if (typeof value !== 'string') {
            throw new LocatorException(`Invalid wait profile for locator '${locatorName}' ` + `on page '${pageName}'. Expected a string.`);
        }

        const normalized = value.trim().toUpperCase();

        if (!Object.values(WaitProfile)
            .includes(normalized as WaitProfile)) {
            throw new LocatorException(`Unsupported wait profile '${value}' ` + `for locator '${locatorName}' ` + `on page '${pageName}'.`);
        }

        return normalized as WaitProfile;
    }


    /**
     * Returns metadata for a page.
     */
    static getPageMeta(pageName: string): PageMeta {
        const matchingPageName = Array.from(this.pages.keys()).find(key => key.toLowerCase() === pageName.toLowerCase());

        if (!matchingPageName) {
            throw new LocatorException(`Page '${pageName}' not found in LocatorRegistry.`);
        }

        return this.pages.get(matchingPageName)!;
    }


    static getPageUrl(pageName: string): string | undefined {
        return this
            .getPageMeta(pageName).pageUrl;
    }


    static getPageTitle(pageName: string): string | undefined {
        return this
            .getPageMeta(pageName).pageTitle;
    }


    static getUrlRegex(pageName: string): string | undefined {
        return this
            .getPageMeta(pageName).urlRegex;
    }


    /**
     * Returns all locator candidates for a field.
     */
    static getCandidates(pageName: string, locatorName: string, parameters: Record<string, string> = {}): LocatorCandidate[] {

        const page = this.getPageMeta(pageName);
        const locatorMeta = page.locators[locatorName];

        if (!locatorMeta) {
            throw new LocatorException(`Locator '${locatorName}' not found on page '${pageName}'.`);
        }

        return locatorMeta.locator.map(candidate => ({
            strategy: candidate.strategy,

            selector: this.interpolate(candidate.selector, parameters)
        }));
    }

    static getWaitProfile(pageName: string, locatorName: string): WaitProfile {

        const page = this.getPageMeta(pageName);

        const locatorMeta = page.locators[locatorName];

        if (!locatorMeta) {
            throw new LocatorException(`Locator '${locatorName}' not found on page '${pageName}'.`);
        }

        return locatorMeta.waitProfile;
    }

    static isPageLoadCheckLocator(pageName: string, locatorName: string): boolean {

        const page = this.getPageMeta(pageName);

        const locatorMeta = page.locators[locatorName];

        if (!locatorMeta) {
            throw new LocatorException(`Locator '${locatorName}' not found on page '${pageName}'.`);
        }

        return locatorMeta.pageLoadCheck;
    }


    /**
     * Returns every locator name defined for a page.
     */
    static getLocatorNames(pageName: string): string[] {
        const page = this.getPageMeta(pageName);
        return Object.keys(page.locators);
    }


    /**
     * Replaces placeholders such as:
     *
     * //div[text()='{value}']
     *
     * using:
     *
     * { value: 'Active' }
     */
    static interpolate(selector: string, parameters: Record<string, string>): string {
        let result = selector;
        for (const [key, value] of Object.entries(parameters)) {

            result = result.replaceAll(`{${key}}`, value);
        }

        const unresolved = result.match(/\{[^{}]+\}/g);
        if (unresolved) {
            throw new LocatorException(`Unresolved locator parameter(s): ${unresolved.join(', ')} in selector '${selector}'.`);
        }

        return result;
    }


    /**
     * Useful mainly for unit testing/debugging.
     */
    static getPageNames(): string[] {
        return Array.from(this.pages.keys());
    }


    /**
     * Clears the in-memory registry.
     */
    static clear(): void {
        this.pages.clear();
    }
}