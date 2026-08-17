import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';
import { UiActions } from './UiActions.js';

export type Dataset = Record<string, unknown>;
export type DataFile = Record<string, Dataset>;

export interface DataKeyParts {
    page: string;
    fieldName: string;
    fieldType: string;
}

export class DataException extends Error {

    constructor(message: string) {
        super(message);
        this.name = 'DataException';
    }
}

export class DataRegistry {

    /**
     * Converts a feature file path into the corresponding test-data YAML path.
     *
     * Example:
     *
     * test/features/cogmento_login.feature
     *
     * becomes:
     *
     * test/testdata/cogmento_login_data.yml
     */
    static getDataFilePath(scenarioUri: string): string {

        let featurePath = scenarioUri;

        if (featurePath.startsWith('file://')) {
            featurePath = featurePath.replace('file://', '');
        }

        const fileName = path.basename(featurePath);
        const extension = path.extname(fileName);
        const stem = extension ? fileName.substring(0, fileName.length - extension.length) : fileName;
        return path.join(process.cwd(), 'test', 'testdata', `${stem}_data.yml`);
    }

    /**
     * Reads and parses a YAML test-data file.
     *
     * Expected YAML structure:
     *
     * HappyPathLogin:
     *   login_username_input: "username"
     *   login_password_input: "password"
     */
    static parseDataFile(dataFilePath: string): DataFile {

        if (!fs.existsSync(dataFilePath)) {
            throw new DataException(`Data file not found: ${dataFilePath}`);
        }

        try {
            const fileContents = fs.readFileSync(dataFilePath, 'utf8');
            const rawData = yaml.load(fileContents);
            if (rawData === null || typeof rawData !== 'object' || Array.isArray(rawData)) {
                throw new DataException(`Top-level of data file must be a mapping: ${dataFilePath}`);
            }

            const parsedData: DataFile = {};
            for (const [datasetName, datasetValue] of Object.entries(rawData)) {
                if (datasetValue === null || typeof datasetValue !== 'object' || Array.isArray(datasetValue)) {
                    throw new DataException(`Dataset '${datasetName}' must be a mapping in: ${dataFilePath}`);
                }
                parsedData[datasetName] = datasetValue as Dataset;
            }

            return parsedData;

        } catch (error) {
            if (error instanceof DataException) {
                throw error;
            }
            throw new DataException(`Failed to parse data file: ${dataFilePath}. ` + `${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Returns a specific dataset from the parsed YAML file.
     */
    static extractDataset(data: DataFile, datasetName: string): Dataset {

        const dataset = data[datasetName];

        if (!dataset) {
            const availableDatasets = Object.keys(data).join(', ');
            throw new DataException(`Dataset '${datasetName}' not found. ` + `Available: ${availableDatasets}`);
        }

        return dataset;
    }

    /**
     * Parses:
     *
     * <page>_<field>_<type>
     *
     * Example:
     *
     * login_username_input
     *
     * page      = login
     * fieldName = username
     * fieldType = input
     *
     *
     * Example with underscores inside field name:
     *
     * login_assert_error_message_text
     *
     * page      = login
     * fieldName = assert_error_message
     * fieldType = text
     */
    static splitKey(key: string): DataKeyParts {

        const parts = key.split('_');

        if (parts.length < 3) {
            throw new DataException(`Invalid data key '${key}'. ` + `Expected '<page>_<field>_<type>'.`);
        }

        const page = parts[0]!;
        const fieldType = parts[parts.length - 1]!;

        const fieldName = parts
            .slice(1, parts.length - 1)
            .join('_');

        return {
            page, fieldName, fieldType
        };
    }

    static async mapDataToFields(
        dataset: Record<string, unknown>,
        pageName: string,
        uiActions: UiActions
    ): Promise<void> {

        const pageKey = pageName.replace(/\s+/g, '').toLowerCase();

        for (const [key, value] of Object.entries(dataset)) {

            const {page, fieldName, fieldType} = this.splitKey(key);
            if (page.toLowerCase() !==pageName.toLowerCase()) {
                continue;
            }

            switch (fieldType) {
                case 'input':
                    await uiActions.typeText(page, fieldName, String(value));
                    break;

                case 'checkbox':
                    await uiActions.selectCheckbox(page, fieldName, this.toBoolean(value));
                    break;

                case 'radio':
                    await uiActions.selectRadio(page, fieldName);
                    break;

                case 'selecttext':
                    await uiActions.selectDropdownOptionByText(page, fieldName, String(value));
                    break;

                case 'selectvalue':
                    await uiActions.selectDropdownOptionByValue(page, fieldName, String(value));
                    break;

                case 'selectindex':
                    await uiActions.selectDropdownOptionByIndex(page, fieldName, Number(value));
                    break;

                case 'dbutton': {

                    const menuKey = `${page}_${fieldName}_menu_dlist`;
                    const menuValue = dataset[menuKey];
                    if (menuValue === undefined || menuValue === null) {
                        throw new Error(`No corresponding dlist entry found for ` + `dropdown '${key}'. Expected '${menuKey}'.`);
                    }

                    const menuFieldName = `${fieldName}_menu`;
                    await uiActions.selectFromCustomDropdown(page, fieldName, menuFieldName, String(menuValue));

                    break;
                }

                case 'dlist':

                    /*
                     * dlist is handled together with its
                     * corresponding dbutton.
                     */
                    break;

                case 'text':
                    // Assertion/reference data.
                    // No UI population action required.
                    break;

                default:
                    throw new DataException(`Unsupported field type '${fieldType}' in data key '${key}'.`);
            }
        }
    }

    private static toBoolean(value: unknown): boolean {

        if (typeof value === 'boolean') {
            return value;
        }

        if (typeof value === 'string') {
            if (value.toLowerCase() === 'true') {
                return true;
            }

            if (value.toLowerCase() === 'false') {
                return false;
            }
        }

        throw new DataException(
            `Cannot convert value '${String(value)}' to boolean.`
        );
    }


}