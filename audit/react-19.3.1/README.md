# React v19.3.1 full-build security validation

This validation branch is based on audited source commit `61aa00df822d0eb76d0362eb8b6fdd3527693efe`.

The workflow performs:
1. Root Yarn Classic dependency installation from the committed lockfile.
2. Compiler workspace dependency installation from `compiler/yarn.lock`.
3. Full React monorepo release-channel build (`yarn build`).
4. Full root Jest suite (`yarn test --runInBand`).
5. ESM-01 end-to-end test against the source-built `react-server-dom-esm` server bundle, including an out-of-root traversal, an in-root control, and a rejected non-prefix control.
6. SSR-CUSTOM-01 test against the source-built React and ReactDOM bundles, including execution of the serialized handler in jsdom.

The ESM test proves module import and execution outside the configured root; it does not by itself prove exfiltration of arbitrary secrets or remote code execution in every framework deployment. The SSR test proves the output and browser interpretation of the custom-element handler. Deployment exploitability remains a separate question.

All test logs and results are uploaded as a GitHub Actions artifact. The complete React test suite may take substantial time.
