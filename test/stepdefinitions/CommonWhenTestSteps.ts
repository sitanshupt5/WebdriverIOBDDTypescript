import {
    When
} from '@wdio/cucumber-framework';

import {
    DataRegistry
} from '../utils/DataRegistry.js';

import {
    UiActions
} from '../utils/UiActions.js';

import type {
    TestContext
} from '../utils/TestContext.js';
import {LocatorRegistry} from "../utils/LocatorRegistry.js";


When('I enter text {string} in {string} field on {string} page',
    async function (this: TestContext, text: string, fieldName: string, pageName: string): Promise<void> {

    const uiActions = new UiActions();
    await uiActions.typeText(pageName, fieldName, text);
});


When('I click on {string} on {string} page',
    async function (this: TestContext, fieldName: string, pageName: string): Promise<void> {

    const uiActions = new UiActions();
    await uiActions.click(pageName, fieldName);
});


When('I populate the fields in {string} page with corresponding data',
    async function (this: TestContext, pageName: string): Promise<void> {

    if (!this.dataset) {
        throw new Error('No dataset has been loaded for the scenario.');
    }

    const uiActions = new UiActions();

    await DataRegistry.mapDataToFields(this.dataset, pageName, uiActions);
});


When('I switch to {string} overlay on {string} page',
    async function (this: TestContext, frameLocator: string, pageName: string): Promise<void> {

    const uiActions = new UiActions();
    await uiActions.switchToFrame(pageName, frameLocator);
});


When('I switch to parent frame', async function (this: TestContext): Promise<void> {

    const uiActions = new UiActions();
    await uiActions.switchToParentFrame();
});


When('I switch to default content', async function (this: TestContext): Promise<void> {

    const uiActions = new UiActions();
    await uiActions.switchToDefaultContent();
});

When('I navigate to {string} page using {string} option', async function (this: TestContext, pageName: string, option: string): Promise<void> {

    const opt = option.trim().toLowerCase();

    const uiActions = new UiActions();

    if (opt === 'sidebar') {

        /*
         * Hover over the sidebar to expose
         * the navigation controls.
         */
        await uiActions.moveToElement(pageName, 'sidebar');

        /*
         * CreateNewContact -> createnewcontact_button
         * Contacts         -> contacts_button
         */
        const key = `${pageName.toLowerCase()}_button`;
        await uiActions.click(pageName, key);

        /*
         * Move the mouse away from the sidebar.
         */
        await uiActions.moveToElement(pageName, 'banner');

        /*
         * Same behavior as SeleniumBDDJava:
         * URL verification here is optional.
         *
         * The following Then step performs the
         * full page verification anyway.
         */
        try {
            await uiActions.verifyPageUrlMatchesRegistry(pageName, false);
        } catch {
            // URL check optional after sidebar navigation.
        }

    } else if (opt === 'page_url') {
        const url = LocatorRegistry.getPageUrl(pageName);
        if (!url) {
            throw new Error(`No page_url configured for page '${pageName}'.`);
        }
        await browser.url(url);

    } else {

        throw new Error(`Unsupported navigation option '${option}'. ` + `Use 'sidebar' or 'page_url'.`);
    }
});