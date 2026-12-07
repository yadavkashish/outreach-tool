import 'dotenv/config';
import { Pool } from 'pg';

const databaseUrl=process.env.DATABASE_URL;
if(!databaseUrl) throw new Error('DATABASE_URL is required. Set it in .env before starting Relay.');
try{const parsed=new URL(databaseUrl);if(!['postgres:','postgresql:'].includes(parsed.protocol))throw new Error('not PostgreSQL')}catch{throw new Error('DATABASE_URL must be a valid PostgreSQL connection string.');}
// Do not set `ssl` here: pg preserves TLS options from Neon’s supplied URL.
export const pool=new Pool({connectionString:databaseUrl});
export const query=(text,params=[])=>pool.query(text,params);
export async function transaction(work){const client=await pool.connect();try{await client.query('BEGIN');const value=await work(client);await client.query('COMMIT');return value}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}}
export async function verifyDatabase(){await query('SELECT 1');}
