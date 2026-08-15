export class UiActions {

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