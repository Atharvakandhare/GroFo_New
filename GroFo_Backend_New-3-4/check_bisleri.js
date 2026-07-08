import fetch from 'node-fetch';

async function test() {
    try {
        const response = await fetch('http://localhost:5000/api/products');
        const data = await response.json();
        console.log('Products:', JSON.stringify(data.products.map(p => ({ id: p.id, name: p.name, parentId: p.parentId })), null, 2));

        const bisleri = data.products.find(p => p.name.includes('Bisleri'));
        if (bisleri) {
            console.log('Fetching details for Bisleri:', bisleri.id);
            const detailRes = await fetch(`http://localhost:5000/api/products/${bisleri.id}`);
            const detailData = await detailRes.json();
            console.log('Detail Response:', JSON.stringify(detailData, null, 2));
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

test();
