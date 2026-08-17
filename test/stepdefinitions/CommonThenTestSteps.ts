import {
    Then
} from '@wdio/cucumber-framework';

import {
    UiActions
} from '../utils/UiActions.js';

import type {
    TestContext
} from '../utils/TestContext.js';


Then('I verify navigation to {string} page', async function (this: TestContext, pageName: string) {

    const uiActions = new UiActions();

    await uiActions.verifyNavigationToPage(pageName);
});

Then('I verify {string} text on {string} page',
    async function (this: TestContext, messageName: string, pageName: string): Promise<void> {

    if (!this.dataset) {
        throw new Error('No dataset has been loaded for the scenario.');
    }

    const pageKey = pageName
        .replace(/\s+/g, '')
        .toLowerCase();

    const dataKey = `${pageKey}_assert_${messageName}`;

    if (!(dataKey in this.dataset)) {
        throw new Error(`Expected message key '${dataKey}' ` + `not found in dataset ` + `'${this.datasetName ?? '(unknown)'}'.`);
    }

    const expected = String(this.dataset[dataKey]);
    const uiActions = new UiActions();
    const actual = await uiActions.getText(pageName, messageName);
    const normalize = (value: string): string => value
        .replace(/\s+/g, ' ')
        .trim();

    if (normalize(actual) !== normalize(expected)) {
        throw new Error(`Message text mismatch for ` + `${pageName}.${messageName}. ` + `Expected '${expected}', ` + `but found '${actual}'.`);
    }
});