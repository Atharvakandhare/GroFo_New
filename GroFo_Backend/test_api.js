import fetch from 'node-fetch';

async function testApi() {
  try {
    const res = await fetch('http://localhost:5000/api/stores?storeCategory=GROCERY');
    const data = await res.json();
    console.log('API RESPONSE:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('API FETCH ERROR:', err.message);
  }
}

testApi();
