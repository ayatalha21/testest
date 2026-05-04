const fetch = require('node-fetch');

const run = async () => {
  const schedule = {
    "1": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "2": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "3": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "4": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "5": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "6": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
    "7": { isOpen: true, windows: [{ start: "08:00", end: "22:00" }] },
  };

  const res = await fetch('http://localhost:5000/api/admin/business-hours', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ schedule, dryRun: true })
  });
  
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
};

run();
