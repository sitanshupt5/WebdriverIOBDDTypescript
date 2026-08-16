import {
    Given
} from '@wdio/cucumber-framework';

import {
    DataRegistry
} from '../utils/DataRegistry.js';

import {
    LocatorRegistry
} from '../utils/LocatorRegistry.js';

import type {
    TestContext
} from '../utils/TestContext.js';


Given('Dataset {string} is loaded for the scenario', function (this: TestContext, datasetName: string) {

    /*
     * Temporary feature path for our first execution.
     *
     * We will replace this with the actual Cucumber
     * scenario URI once the basic execution flow works.
     */
    if (!this.featureUri) {
        throw new Error('Feature URI is not available in TestContext.');
    }

    const dataFilePath = DataRegistry.getDataFilePath(this.featureUri);

    const dataFileContent = DataRegistry.parseDataFile(dataFilePath);

    const dataset = DataRegistry.extractDataset(dataFileContent, datasetName);

    this.dataFilePath = dataFilePath;

    this.dataFileContent = dataFileContent;

    this.datasetName = datasetName;

    this.dataset = dataset;
});


Given('I open {string} page of the application', async function (this: TestContext, pageName: string) {

    LocatorRegistry.scanAll();

    const pageUrl = LocatorRegistry.getPageUrl(pageName);

    if (!pageUrl) {
        throw new Error(`No page_url configured for page '${pageName}'.`);
    }

    await browser.url(pageUrl);
});