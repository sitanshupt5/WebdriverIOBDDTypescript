import { WaitFactory } from './WaitFactory.js';
import { WaitProfile } from './WaitProfile.js';
import { LocatorRegistry } from './LocatorRegistry.js';

export class UiActions {

    private parentWindowHandle?: string;

    private buildSelector(strategy: string, selector: string): string {

        switch (strategy.toLowerCase()) {

            case 'xpath':
            case 'css':
                return selector;

            case 'id':
                return `[id="${selector}"]`;

            case 'name':
                return `[name="${selector}"]`;

            case 'class':
                return `.${selector}`;

            case 'tag':
                return selector;

            case 'link':
                return `=${selector}`;

            case 'plink':
                return `*=${selector}`;

            default:
                throw new Error(`Unsupported locator strategy '${strategy}'.`);
        }
    }

    async waitForElementPresent(selector: string, profile: WaitProfile): Promise<WebdriverIO.Element> {

        const element = $(selector);
        await element.waitForExist({
            timeout: WaitFactory.getTimeout(profile),
            interval: WaitFactory.getPollingInterval(profile),
            timeoutMsg: `Element was not present within the expected time. Selector: ${selector}`
        });

        return await element.getElement();
    }

    async waitForElementVisible(selector: string, profile: WaitProfile): Promise<WebdriverIO.Element> {

        const element = $(selector);
        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(profile),
            interval: WaitFactory.getPollingInterval(profile),
            timeoutMsg: `Element was not visible within the expected time. Selector: ${selector}`
        });

        return await element.getElement();
    }

    async waitForElementClickable(selector: string, profile: WaitProfile): Promise<WebdriverIO.Element> {

        const element = $(selector);
        await element.waitForClickable({
            timeout: WaitFactory.getTimeout(profile),
            interval: WaitFactory.getPollingInterval(profile),
            timeoutMsg: `Element was not clickable within the expected time. Selector: ${selector}`
        });

        return await element.getElement();
    }

    async findElement(pageName: string, locatorName: string, parameters: Record<string, string> = {}): Promise<WebdriverIO.Element> {

        const candidates = LocatorRegistry.getCandidates(pageName, locatorName, parameters);
        const waitProfile = LocatorRegistry.getWaitProfile(pageName, locatorName);
        let lastError: unknown;

        for (const candidate of candidates) {
            const selector = this.buildSelector(candidate.strategy, candidate.selector);
            try {
                return await this.waitForElementPresent(selector, waitProfile);
            } catch (error) {
                lastError = error;
            }
        }
        throw new Error(`Unable to locate '${locatorName}' on page '${pageName}'. `
            + `All locator candidates failed. ` + `${lastError instanceof Error ? lastError.message : ''}`);
    }

    async findAllElements(pageName: string, locatorName: string, parameters: Record<string, string> = {}): Promise<WebdriverIO.ElementArray> {

        const candidates = LocatorRegistry.getCandidates(pageName, locatorName, parameters);
        const waitProfile = LocatorRegistry.getWaitProfile(pageName, locatorName);
        let lastError: unknown;
        for (const candidate of candidates) {
            const selector = this.buildSelector(candidate.strategy, candidate.selector);
            try {
                await this.waitForElementPresent(selector, waitProfile);
                const elements = $$(selector);
                if (await elements.length > 0) {
                    return await elements.getElements();
                }
            } catch (error) {
                lastError = error;
            }
        }
        throw new Error(`Unable to locate elements '${locatorName}' on page '${pageName}'. `
            + `All locator candidates failed. ` + `${lastError instanceof Error ? lastError.message : ''}`);
    }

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

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.setValue(value);
    }

    async click(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForClickable({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });
        await element.click();
    }

    async doubleClick(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);
        await element.waitForClickable({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.doubleClick();
    }

    async moveToElement(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        await element.moveTo();
    }

    async getText(page: string, fieldName: string): Promise<string> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);
        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        return await element.getText();
    }

    async isElementSelected(page: string, fieldName: string): Promise<boolean> {

        const element = await this.findElement(page, fieldName);
        return await element.isSelected();
    }

    async selectRadio(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const selected = await element.isSelected();

        if (!selected) {
            const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

            await element.waitForClickable({
                timeout: WaitFactory.getTimeout(waitProfile),
                interval: WaitFactory.getPollingInterval(waitProfile)
            });

            await element.click();
        }
    }

    async selectCheckbox(page: string, fieldName: string, shouldBeSelected: boolean): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const currentlySelected = await element.isSelected();
        if (currentlySelected !== shouldBeSelected) {
            const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);
            await element.waitForClickable({
                timeout: WaitFactory.getTimeout(waitProfile),
                interval: WaitFactory.getPollingInterval(waitProfile)
            });

            await element.click();
        }
    }

    async unselectCheckbox(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const selected = await element.isSelected();

        if (selected) {
            const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);
            await element.waitForClickable({
                timeout: WaitFactory.getTimeout(waitProfile),
                interval: WaitFactory.getPollingInterval(waitProfile)
            });

            await element.click();
        }
    }

    async selectDropdownOptionByText(page: string, fieldName: string, value: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.selectByVisibleText(value);
    }

    async selectDropdownOptionByValue(page: string, fieldName: string, value: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.selectByAttribute('value', value);
    }

    async selectDropdownOptionByIndex(page: string, fieldName: string, index: number): Promise<void> {

        const element = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.selectByIndex(index);
    }

    async selectFromCustomDropdown(page: string, fieldName: string, value: string): Promise<void> {

        /*
         * Open the custom dropdown.
         */
        await this.click(page, fieldName);

        /*
         * By convention:
         * * status_dropdown
         *      ↓
         * status_dropdown_menu
         */
        const menuFieldName = `${fieldName}_menu`;
        await this.selectFromMenu(page, menuFieldName, value);
    }

    async selectFromMenu(page: string, fieldName: string, value: string): Promise<void> {

        const element = await this.findElement(page, fieldName, {
            value: value
        });

        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await element.waitForClickable({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await element.click();
    }

    async scrollPage(x: number, y: number): Promise<void> {

        await browser.execute((scrollX: number, scrollY: number) => {
            window.scrollBy(scrollX, scrollY);
        }, x, y);
    }

    async scrollToTop(): Promise<void> {

        await browser.execute(() => {
            window.scrollTo(0, 0);
        });
    }

    async scrollToEnd(): Promise<void> {

        await browser.execute(() => {
            window.scrollTo(0, document.body.scrollHeight);
        });
    }

    async scrollToElement(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        await element.scrollIntoView({
            block: 'center', inline: 'center'
        });
    }

    async highlightElement(page: string, fieldName: string): Promise<void> {

        const element = await this.findElement(page, fieldName);
        await browser.execute((target: HTMLElement) => {

            target.style.outline = '3px solid red';
            target.style.outlineOffset = '2px';
        }, element);
    }

    async acceptAlert(): Promise<void> {

        await browser.acceptAlert();
    }

    async dismissAlert(): Promise<void> {

        await browser.dismissAlert();
    }

    async getAlertText(): Promise<string> {

        return await browser.getAlertText();
    }

    async switchToFrame(page: string, fieldName: string): Promise<void> {

        const frameElement = await this.findElement(page, fieldName);
        const waitProfile = LocatorRegistry.getWaitProfile(page, fieldName);

        await frameElement.waitForDisplayed({
            timeout: WaitFactory.getTimeout(waitProfile),
            interval: WaitFactory.getPollingInterval(waitProfile)
        });

        await browser.switchFrame(frameElement);
    }

    async switchToParentFrame(): Promise<void> {

        await browser.switchToParentFrame();
    }

    async switchToDefaultContent(): Promise<void> {

        await browser.switchFrame(null);
    }

    async switchToWindow(pageTitle: string, pageUrl: string): Promise<void> {

        if (!this.parentWindowHandle) {
            this.parentWindowHandle = await browser.getWindowHandle();
        }

        const handles = await browser.getWindowHandles();

        for (const handle of handles) {

            await browser.switchToWindow(handle);
            const currentTitle = await browser.getTitle();
            const currentUrl = await browser.getUrl();
            const titleMatches = !pageTitle || currentTitle.includes(pageTitle);
            const urlMatches = !pageUrl || currentUrl.includes(pageUrl);

            if (titleMatches && urlMatches) {
                return;
            }
        }

        throw new Error(`Unable to find a window matching ` + `title '${pageTitle}' and URL '${pageUrl}'.`);
    }

    async switchToParentWindow(): Promise<void> {

        if (!this.parentWindowHandle) {
            throw new Error('Parent window handle has not been captured.');
        }

        await browser.switchToWindow(this.parentWindowHandle);
    }

    // async typeText(page: string, fieldName: string, value: string): Promise<void> {
    //
    //     console.log(`[DUMMY] typeText -> page=${page}, field=${fieldName}, value=${value}`);
    // }
    //
    // async click(page: string, fieldName: string): Promise<void> {
    //
    //     console.log(`[DUMMY] click -> page=${page}, field=${fieldName}`);
    // }

    // async selectCheckbox(page: string, fieldName: string, value: boolean): Promise<void> {
    //
    //     console.log(`[DUMMY] selectCheckbox -> page=${page}, field=${fieldName}, value=${value}`);
    // }
    //
    // async selectRadio(page: string, fieldName: string): Promise<void> {
    //
    //     console.log(`[DUMMY] selectRadio -> page=${page}, field=${fieldName}`);
    // }

    // async selectDropdownOptionByText(page: string, fieldName: string, value: string): Promise<void> {
    //
    //     console.log(`[DUMMY] selectDropdownOptionByText -> page=${page}, field=${fieldName}, value=${value}`);
    // }
    //
    // async selectDropdownOptionByValue(page: string, fieldName: string, value: string): Promise<void> {
    //
    //     console.log(`[DUMMY] selectDropdownOptionByValue -> page=${page}, field=${fieldName}, value=${value}`);
    // }
    //
    // async selectDropdownOptionByIndex(page: string, fieldName: string, value: number): Promise<void> {
    //
    //     console.log(`[DUMMY] selectDropdownOptionByIndex -> page=${page}, field=${fieldName}, value=${value}`);
    // }
    //
    // async selectFromCustomDropdown(page: string, fieldName: string, value: string): Promise<void> {
    //
    //     console.log(`[DUMMY] selectFromCustomDropdown -> page=${page}, field=${fieldName}, value=${value}`);
    // }
}