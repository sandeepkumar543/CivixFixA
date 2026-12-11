const baseUrl = process.env.API_URL || 'https://civixfix-backend.onrender.com/api/v1';

fetch(`${baseUrl}/departments`)
  .then((res) => res.json())
  .then(console.log)
  .catch(console.error);
