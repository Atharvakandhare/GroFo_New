
const LOGIN_API = 'http://localhost:5000/auth/verify-otp';
const ADDRESS_API = 'http://localhost:5000/api/addresses';

async function testFullAddressFlow() {
  try {
    console.log('--- Starting Full Address Flow Test ---');

    // 1. Mock Login (using the test credentials provided in previous turns)
    console.log('Logging in...');
    const loginRes = await fetch(LOGIN_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9307092776', otp: '123456' })
    });
    const loginData = await loginRes.json();
    
    if (!loginRes.ok) {
        console.error('Login Failed:', loginData);
        return;
    }
    
    const token = loginData.token;
    console.log('Logged in successfully. Token received.');

    // 2. Add Address
    console.log('Adding address...');
    const addRes = await fetch(ADDRESS_API, {
      method: 'POST',
      headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        label: 'OTHER',
        line1: '123 Test Street, Node City',
        city: 'Node City',
        state: 'JS State',
        pincode: '123456',
        lat: 12.3456,
        lng: 78.9012,
        isDefault: true
      })
    });
    
    const addData = await addRes.json();
    console.log('Add Status:', addRes.status);
    console.log('Add Response:', JSON.stringify(addData, null, 2));

    if (addRes.status === 201 && addData.success) {
      console.log('SUCCESS: Address created and response format verified.');
      console.log('Verifying address object structure...');
      if (addData.address && addData.address.id && addData.address.line1) {
          console.log('Address object is VALID.');
      } else {
          console.log('CRITICAL: Address object is MISSING expected fields!');
      }
    } else {
      console.error('FAILED to create address.');
    }

    console.log('--- Full Address Flow Test Completed ---');
  } catch (err) {
    console.error('Test Error:', err.message);
  }
}

testFullAddressFlow();
