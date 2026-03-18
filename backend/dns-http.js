import https from 'https';

https.get('https://dns.google/resolve?name=_mongodb._tcp.manav.yr1kgau.mongodb.net&type=SRV', (res) => {
  let data = '';
  res.on('data', chunk => { data += chunk; });
  res.on('end', () => {
    const json = JSON.parse(data);
    console.log(JSON.stringify(json, null, 2));
    if (json.Answer) {
      const hosts = json.Answer.map(ans => ans.data.split(' ')[3] + ':' + ans.data.split(' ')[2]).join(',');
      console.log('Hosts:', hosts);
    }
  });
});
