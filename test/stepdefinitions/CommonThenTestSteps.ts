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