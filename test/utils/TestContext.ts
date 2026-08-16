import {
    World, setWorldConstructor
} from '@wdio/cucumber-framework';

export class TestContext extends World {

    projectRoot?: string;

    featureUri?: string;

    dataFileContent?: Record<string, Record<string, unknown>>;

    dataFilePath?: string;

    dataset?: Record<string, unknown>;

    datasetName?: string;
}

setWorldConstructor(TestContext);