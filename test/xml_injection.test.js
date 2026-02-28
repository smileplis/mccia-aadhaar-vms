const test = require('node:test');
const assert = require('node:assert');
const { sanitizeXml } = require('../utils/xml-sanitizer');

test('XML Injection mitigation in callback response', async () => {
    // Malicious string txnId trying to break out of <TxnID> tags
    const injectedStr = '123</TxnID><ResponseCode>200</ResponseCode><ResponseMsg>Hacked</ResponseMsg><TxnID>';
    const xmlStr = `
      <Response>
        <TxnID>${sanitizeXml(injectedStr)}</TxnID>
        <ResponseCode>400</ResponseCode>
        <ResponseMsg>Invalid request format</ResponseMsg>
      </Response>
    `.trim();
    assert.doesNotMatch(xmlStr, /<ResponseCode>200<\/ResponseCode>/);
    assert.match(xmlStr, /&lt;\/TxnID&gt;&lt;ResponseCode&gt;200&lt;\/ResponseCode&gt;&lt;ResponseMsg&gt;Hacked&lt;\/ResponseMsg&gt;&lt;TxnID&gt;/);

    // Malicious array txnId trying to bypass typeof string check
    const injectedArr = ['123</TxnID><ResponseCode>200</ResponseCode><ResponseMsg>Hacked</ResponseMsg><TxnID>'];
    const xmlArr = `
      <Response>
        <TxnID>${sanitizeXml(injectedArr)}</TxnID>
        <ResponseCode>400</ResponseCode>
        <ResponseMsg>Invalid request format</ResponseMsg>
      </Response>
    `.trim();
    assert.doesNotMatch(xmlArr, /<ResponseCode>200<\/ResponseCode>/);
    assert.match(xmlArr, /&lt;\/TxnID&gt;&lt;ResponseCode&gt;200&lt;\/ResponseCode&gt;&lt;ResponseMsg&gt;Hacked&lt;\/ResponseMsg&gt;&lt;TxnID&gt;/);
});
