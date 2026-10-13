import 'dotenv/config';
import {Pool} from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error('A variável de ambiente DATABASE_URL não está definida.');
}

const pool = new Pool({
    connectionString : connectionString,
})

export default pool;