import {
    After
} from '@wdio/cucumber-framework';

After(
    async function (): Promise<void> {

        await browser.deleteCookies();

        await browser.execute(
            () => {
                window.localStorage.clear();
                window.sessionStorage.clear();
            }
        );
    }
);