import dns from 'dns';

dns.resolveSrv('_mongodb._tcp.manav.yr1kgau.mongodb.net', (err, addresses) => {
  if (err) {
    console.error('SRV Error:', err.message);
    
    // Fallback: try resolving txt record
    dns.resolveTxt('manav.yr1kgau.mongodb.net', (err2, txt) => {
        if(err2) console.error('TXT Error:', err2.message);
        else console.log('TXT:', txt);
    });
  } else {
    console.log('SRV Addresses:', addresses);
    const hosts = addresses.map(a => `${a.name}:${a.port}`).join(',');
    console.log(`Standard URI: mongodb://${hosts}/fleww?ssl=true&replicaSet=atlas-xxxx-shard-0&authSource=admin&retryWrites=true&w=majority`);
  }
});
