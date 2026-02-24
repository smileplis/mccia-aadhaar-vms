process.env.PORT = '3001'; // Set port before require
const http = require('http');
const { server } = require('../server');

console.log('Waiting for server to be ready...');

setTimeout(() => {
  const payload = JSON.stringify({
    txn: '123</TxnID><InjectedTag>Evil</InjectedTag><TxnID>',
    credential: 'valid-credential'
  });

  const req = http.request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/callback',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': payload.length
    }
  }, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('Response:', data);

      // Check if the injected tag is escaped
      // The sanitization escapes the whole string passed to it.
      // passed string: "123</TxnID><InjectedTag>Evil</InjectedTag><TxnID>"
      // escaped: "123&lt;/TxnID&gt;&lt;InjectedTag&gt;Evil&lt;/InjectedTag&gt;&lt;TxnID&gt;"

      const expectedEscaped = '123&lt;/TxnID&gt;&lt;InjectedTag&gt;Evil&lt;/InjectedTag&gt;&lt;TxnID&gt;';

      if (data.includes(expectedEscaped)) {
        console.log('SUCCESS: XML Injection mitigated (content escaped)');
        server.close();
        process.exit(0);
      } else if (data.includes('<InjectedTag>Evil</InjectedTag>')) {
        console.log('FAILURE: XML Injection still possible');
        server.close();
        process.exit(1);
      } else {
        console.log('FAILURE: Unexpected response format');
        server.close();
        process.exit(1);
      }
    });
  });

  req.on('error', (e) => {
    console.error('Request error:', e);
    server.close();
    process.exit(1);
  });

  req.write(payload);
  req.end();
}, 2000);
