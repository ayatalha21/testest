const API_URL = 'http://localhost:5000/api';

async function test() {
  try {
    console.log('Fetching clients...');
    const clientsRes = await fetch(`${API_URL}/clients`);
    const clients = await clientsRes.json();
    
    if (clients.length === 0) {
      console.log('No clients found to test with.');
      return;
    }

    const testId = clients[0]._id;
    console.log(`Testing with client ID: ${testId}`);

    // 2. Test toggle-active
    console.log('Toggling active status...');
    const activeRes = await fetch(`${API_URL}/clients/${testId}/toggle-active`, { method: 'PATCH' });
    const activeData = await activeRes.json();
    console.log('Active Toggle Response:', activeData);

    // 3. Test toggle-blacklist
    console.log('Toggling blacklist status...');
    const blacklistRes = await fetch(`${API_URL}/clients/${testId}/toggle-blacklist`, { method: 'PATCH' });
    const blacklistData = await blacklistRes.json();
    console.log('Blacklist Toggle Response:', blacklistData);

  } catch (err) {
    console.error('Test failed:', err);
  }
}

test();
