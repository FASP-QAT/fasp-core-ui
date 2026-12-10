import React, { Component } from 'react';

const DOCS_BASE_URL = 'https://fasp-qat.github.io/qat-documentation';
const DEFAULT_DOC_PATH = '/';
const LOCALE_DOCS_PREFIXES = ['/docs/', '/fr/docs/', '/es/docs/', '/pt/docs/'];

/**
 * Returns the environment- and language-specific documentation URL on the current origin.
 * @param {string | null} lang
 * @returns {string}
 */
export function getDocumentationUrl(lang) {
  let docPath = '/docs/user/acronyms';
  if (lang === 'fr') {
    docPath = '/fr/docs/user/acronyms';
  } else if (lang === 'sp') {
    docPath = '/es/docs/user/acronyms';
  } else if (lang === 'pt') {
    docPath = '/pt/docs/user/acronyms';
  }
  return `${window.location.origin}/#${docPath}`;
}

/**
 * Maps the current top-bar hostname to an environment key passed to the embedded documentation iframe.
 * @param {string} hostname
 * @returns {'prod' | 'demo' | 'uat'}
 */
function getEnvironmentFromHostname(hostname) {
  const normalized = (hostname || '').toLowerCase();
  if (normalized === 'demo.quantificationanalytics.org') {
    return 'demo';
  }
  if (normalized === 'uat.quantificationanalytics.org') {
    return 'uat';
  }
  return 'prod';
}

/**
 * Resolves a safe documentation path under /docs from the current router location.
 * @param {object} location
 * @returns {string}
 */
function getDocPath(location) {
  const pathname = (location && location.pathname) || '';
  if (pathname === '/documentation') {
    return '/';
  }
  if (pathname === '/userManual') {
    return '/docs/user/acronyms';
  }
  if (!pathname.includes('..') && !pathname.includes('//')) {
    if (LOCALE_DOCS_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return pathname;
    }
    if (pathname === '/docs') {
      return '/docs/user/getting-started';
    }
  }
  return DEFAULT_DOC_PATH;
}

class IndexPage extends Component {
  render() {
    const env = getEnvironmentFromHostname(window.location.hostname);
    const docPath = getDocPath(this.props.location);
    const iframeSrc = `${DOCS_BASE_URL}${docPath}?env=${env}`;

    return (
      <div style={{ width: '100%', height: '100vh', overflow: 'hidden', backgroundColor: '#ffffff', colorScheme: 'light' }}>
        <iframe
          src={iframeSrc}
          title="QAT Documentation"
          style={{ width: '100%', height: '100%', border: 'none', display: 'block', backgroundColor: '#ffffff', colorScheme: 'light' }}
        />
      </div>
    );
  }
}

export default IndexPage;
