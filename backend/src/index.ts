import 'dotenv/config';
import express, { Request, Response, type NextFunction } from 'express';
import pool from './db';
import locaisRouter from './routes/locais';
import racksRouter from './routes/racks';
import topologiaRouter from './routes/topologia';
import switchesRouter from './routes/switches';
import patchPanelsRouter from './routes/patch-panels';
import pontosRouter from './routes/pontos';
import authRouter from './routes/auth';
import usuariosRouter from './routes/usuarios';
import buscaRouter from './routes/busca';
import testesRouter from './routes/testes';
import relatoriosRouter from './routes/relatorios';
import dispositivosRouter from './routes/dispositivos';
import historicoRouter from './routes/historico';
import manutencaoRouter from './routes/manutencao';
import etiquetasRouter from './routes/etiquetas';
import cabeamentoRouter from './routes/cabeamento';
import { exigirUsuario } from './auth';

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/usuarios', exigirUsuario, usuariosRouter);
const exigirTecnico = (req: Request, res: Response, next: NextFunction) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.usuario?.cargo === 'administrador' || req.usuario?.cargo === 'gerente') return next();
    return res.status(403).json({ mensagem: 'Seu cargo permite apenas consultar os dados.' });
};
app.use('/api', exigirUsuario, exigirTecnico);
app.use('/locais', exigirUsuario, exigirTecnico, locaisRouter);
app.use('/api/locais', locaisRouter);
app.use('/api/racks', racksRouter);
app.use('/api/topologia', topologiaRouter);
app.use('/api/switches', switchesRouter);
app.use('/api/patch-panels', patchPanelsRouter);
app.use('/api/pontos', pontosRouter);
app.use('/api/testes', testesRouter);
app.use('/api/relatorios', relatoriosRouter);
app.use('/api/dispositivos', dispositivosRouter);
app.use('/api/historico', historicoRouter);
app.use('/api/manutencao', manutencaoRouter);
app.use('/api/etiquetas', etiquetasRouter);
app.use('/api/cabeamento', cabeamentoRouter);
app.use('/api/busca', buscaRouter);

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
            return res.json({'status' : 'ok', 'mensagem' : 'Conexão com o banco de dados bem-sucedida', 'data' : result.rows[0].count});
    }
    catch (error) {
        console.error('Erro ao conectar ao banco de dados:', error);
        return res.status(500).json({'status' : 'erro', 'mensagem' : 'Erro ao conectar ao banco de dados'});
    }})


app.listen(PORT, ()=>{
    console.log(`Servidor rodando na porta ${PORT}`);
})
