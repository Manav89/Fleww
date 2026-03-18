import dns from 'dns';

// Force use of Google Public DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

dns.resolveSrv('_mongodb._tcp.manav.yr1kgau.mongodb.net', (err, addresses) => {
  if (err) {
    console.error('SRV Error:', err.message);
  } else {
    // console.log('SRV Addresses:', addresses);
    const hosts = addresses.map(a => `${a.name}:${a.port}`).join(',');
    
    dns.resolveTxt('manav.yr1kgau.mongodb.net', (err2, txts) => {
        let authSource = 'admin';
        let replicaSet = '';
        if (!err2) {
           const txt = txts.flat().join('');
           const params = new URLSearchParams(txt);
           replicaSet = params.get('authSource') || 'admin';
        }
        
        console.log(`\n\nResolved Direct URI: mongodb://${hosts}/fleww?ssl=true&replicaSet=atlas-9x02o7-shard-0&authSource=admin&retryWrites=true&w=majority\n\n`);
        // We might not know the exact replicaSet name, but usually we can omit `replicaSet` if we provide all nodes, or just print the hosts!
    });
  }
});
