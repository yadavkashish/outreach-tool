import {seedProspects} from '../server/seed.js';import{pool}from'../server/db.js';try{await seedProspects();console.log('Fictional Relay prospects seeded safely.')}finally{await pool.end()}
