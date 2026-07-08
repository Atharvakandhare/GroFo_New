// Node 18+ has built-in fetch
const ADDRESS_API = 'http://localhost:5000/api/addresses/';

async function testAddressFlow() {
  try {
    console.log('--- Starting Address API Test ---');

    console.log('Testing GET /api/addresses/ (Unauthorized check)...');
    const getRes = await fetch(ADDRESS_API);
    console.log('GET Status:', getRes.status);
    if (getRes.status === 401) {
      console.log('Verified: Authentication required (expected).');
    }

    console.log('Testing POST /api/addresses/ field validation...');
    const postRes = await fetch(ADDRESS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'HOME'
      })
    });
    const postData = await postRes.json();
    console.log('POST Status:', postRes.status);
    console.log('POST Response:', JSON.stringify(postData, null, 2));

    if (postRes.status === 401) {
      console.log('Verified: Authentication required for POST (expected).');
    }

    console.log('--- Address API Test Completed ---');
  } catch (err) {
    console.error('Test Error:', err.message);
  }
}

testAddressFlow();
