export enum WaitProfile {
    QUICK = 'QUICK',
    NORMAL = 'NORMAL',
    ASYNC = 'ASYNC',
    PAGE_LOAD = 'PAGE_LOAD',
    ALERT = 'ALERT',
    BROWSER_STATE = 'BROWSER_STATE'
}

export interface WaitSettings {
    timeout: number;
    pollingInterval: number;
}

export const WaitProfileConfig: Record<WaitProfile, WaitSettings> = {

    [WaitProfile.QUICK]: {
        timeout: 5000,
        pollingInterval: 500
    },

    [WaitProfile.NORMAL]: {
        timeout: 10000,
        pollingInterval: 500
    },

    [WaitProfile.ASYNC]: {
        timeout: 30000,
        pollingInterval: 2000
    },

    [WaitProfile.PAGE_LOAD]: {
        timeout: 30000,
        pollingInterval: 1000
    },

    [WaitProfile.ALERT]: {
        timeout: 10000,
        pollingInterval: 500
    },

    [WaitProfile.BROWSER_STATE]: {
        timeout: 10000,
        pollingInterval: 500
    }
};