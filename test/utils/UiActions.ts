import { WaitFactory } from './WaitFactory.js';
import { WaitProfile } from './WaitProfile.js';
import { LocatorRegistry } from './LocatorRegistry.js';

export class UiActions {

    async verifyNavigationToPage(pageName: string, strictUrl: boolean = false): Promise<void> {
        await this.verifyPageLoaded();
        await this.verifyPageUrlMatchesRegistry(pageName, strictUrl);
        await this.verifyPageHeaderIfPresent(pageName);
        await this.assertAllLocatorsPresent(pageName);
    }

    async verifyPageLoaded(): Promise<void> {

        await WaitFactory.waitUntil(async () => {

            const readyState = await browser.execute(() => document.readyState);

            return readyState === 'complete';
        }, WaitProfile.PAGE_LOAD, 'Page did not reach document.readyState = complete within the expected time.');
    }

    async verifyPageUrlMatchesRegistry(pageName: string, strict: boolean = false): Promise<void> {

        const pageMeta = LocatorRegistry.getPageMeta(pageName);
        const urlRegex = pageMeta.urlRegex;

        if (urlRegex) {
            const regex = new RegExp(urlRegex);
            await WaitFactory.waitUntil(async () => {
                const currentUrl = await browser.getUrl();
                return regex.test(currentUrl);
            }, WaitProfile.BROWSER_STATE, `URL did not match regex for page '${pageName}'. ` + `Regex: ${urlRegex}`);

            return;
        }

        const expectedUrl = pageMeta.pageUrl;

        if (!expectedUrl) {
            throw new Error(`No page_url/url_regex configured for page '${pageName}'.`);
        }

        await WaitFactory.waitUntil(async () => {
            const currentUrl = await browser.getUrl();
            return strict ? currentUrl === expectedUrl : currentUrl.startsWith(expectedUrl);
        }, WaitProfile.BROWSER_STATE, `URL did not match for page '${pageName}'. ` + `Expected ${strict ? 'exactly' : 'to start with'}: ${expectedUrl}`);
    }

    async verifyPageHeaderIfPresent(pageName: string): Promise<void> {

        const pageMeta = LocatorRegistry.getPageMeta(pageName);
        const expectedHeader = pageMeta.pageHeader;

        if (!expectedHeader) {
            return;
        }

        const candidates = LocatorRegistry.getCandidates(pageName, 'page_heading');
        let actualHeader: string | undefined;

        for (const candidate of candidates) {
            try {
                const element = $(candidate.selector);
                await element.waitForDisplayed({
                    timeout: WaitFactory.getTimeout(WaitProfile.PAGE_LOAD),
                    interval: WaitFactory.getPollingInterval(WaitProfile.PAGE_LOAD)
                });
                actualHeader = await element.getText();
                break;
            } catch {
                // Try next fallback candidate.
            }
        }

        if (actualHeader === undefined) {
            throw new Error(`Unable to locate page header for page '${pageName}'.`);
        }

        const normalizeText = (value: string): string => value
            .replace(/\s+/g, '')
            .trim()
            .toLowerCase();

        if (normalizeText(actualHeader) !== normalizeText(expectedHeader)) {
            throw new Error(`Page header mismatch for page '${pageName}'. ` + `Expected '${expectedHeader}', ` + `but found '${actualHeader}'.`);
        }
    }

    async assertAllLocatorsPresent(pageName: string): Promise<void> {

        const locatorNames = LocatorRegistry.getLocatorNames(pageName);
        const timeout = WaitFactory.getTimeout(WaitProfile.PAGE_LOAD);
        const pollingInterval = WaitFactory.getPollingInterval(WaitProfile.PAGE_LOAD);

        for (const locatorName of locatorNames) {
            if (locatorName.includes('menu')) {
                continue;
            }
            if (!LocatorRegistry.isPageLoadCheckLocator(pageName, locatorName)) {
                continue;
            }
            const candidates = LocatorRegistry.getCandidates(pageName, locatorName);
            let locatorFound = false;
            for (const candidate of candidates) {
                try {
                    const element = $(candidate.selector);
                    await element.waitForExist({
                        timeout, interval: pollingInterval
                    });

                    locatorFound = true;
                    break;

                } catch {
                    // Try the next fallback locator.
                }
            }

            if (!locatorFound) {
                throw new Error(`Page load check failed. ` + `Locator '${locatorName}' was not found ` + `on page '${pageName}'.`);
            }
        }
    }

    async typeText(page: string, fieldName: string, value: string): Promise<void> {

        console.log(`[DUMMY] typeText -> page=${page}, field=${fieldName}, value=${value}`);
    }

    async click(page: string, fieldName: string): Promise<void> {

        console.log(`[DUMMY] click -> page=${page}, field=${fieldName}`);
    }

    async selectCheckbox(page: string, fieldName: string, value: boolean): Promise<void> {

        console.log(`[DUMMY] selectCheckbox -> page=${page}, field=${fieldName}, value=${value}`);
    }

    async selectRadio(page: string, fieldName: string): Promise<void> {

        console.log(`[DUMMY] selectRadio -> page=${page}, field=${fieldName}`);
    }

    async selectDropdownOptionByText(page: string, fieldName: string, value: string): Promise<void> {

        console.log(`[DUMMY] selectDropdownOptionByText -> page=${page}, field=${fieldName}, value=${value}`);
    }

    async selectDropdownOptionByValue(page: string, fieldName: string, value: string): Promise<void> {

        console.log(`[DUMMY] selectDropdownOptionByValue -> page=${page}, field=${fieldName}, value=${value}`);
    }

    async selectDropdownOptionByIndex(page: string, fieldName: string, value: number): Promise<void> {

        console.log(`[DUMMY] selectDropdownOptionByIndex -> page=${page}, field=${fieldName}, value=${value}`);
    }

    async selectFromCustomDropdown(page: string, fieldName: string, value: string): Promise<void> {

        console.log(`[DUMMY] selectFromCustomDropdown -> page=${page}, field=${fieldName}, value=${value}`);
    }
}