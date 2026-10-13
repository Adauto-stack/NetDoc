import 'dotenv/config';
import express, { Request, Response } from 'express';
import pool from './db';
import locaisRouter from './routes/locais';

const app = express();
app.use(express.json());
app.use('/locais', locaisRouter);

const PORT = process.env.PORT ?? 3000;

app.get('/', (req: Request, res: Response) => {
    res.send('Servidor ligando na porta 3000');
})

app.get('/saude', (req: Request, res: Response) => {
    res.json({'status' : 'ok', 'mensagem' : 'Servidor rodando', 'nome' : 'NetDoc'},
        
    )
})
app.get('/teste', async (req: Request, res: Response) => {
    try {
            const result = await pool.query('SELECT COUNT(*) FROM locais');
            res.json({'status' : 'ok', 'mensagem' : 'Conexão com o banco de dados bem-sucedida', 'data' : result.rows[0].count});
        
    }
    catch (error) {
        console.error('Erro ao conectar ao banco de dados:', error);
        res.status(500).json({'status' : 'erro', 'mensagem' : 'Erro ao conectar ao banco de dados'});
    }})


app.listen(PORT, ()=>{
    console.log(`Servidor rodando na porta ${PORT}`);
})
