import { Router } from 'express';
import pool from '../db';
const router = Router();

router.get('/teste', async (req, res) =>{
    const result = await pool.query('SELECT COUNT(*) FROM locais');
    res.json({'status' : 'ok', 'mensagem' : 'Conexão com o banco de dados bem-sucedida', 'data' : result.rows[0].count});
})

router.get('/:id', async (req, res) =>{
    const id = Number(req.params.id);
    
    if (Number.isInteger(id) && id > 0) {
        const valorID = await pool.query('SELECT * FROM locais WHERE id = $1', [id]);
        
        // 1. Primeiro verificamos se o array está vazio
        if (valorID.rows.length === 0) {
            return res.status(404).json({'status' : 'erro', 'mensagem' : 'Local não encontrado'});
        }
        
        // 2. Se passou da verificação, significa que encontrou, então retornamos o local
        return res.json({'status' : 'ok', 'mensagem' : 'Local encontrado', 'data' : valorID.rows[0]});
    }
    else {
        return res.status(400).json({'status' : 'erro', 'mensagem' : 'O id fornecido não é um número inteiro válido'});
    }
})

router.get('/', async (req, res) => {
    const response = await pool.query('SELECT * FROM locais ORDER BY bloco, nome' );
    res.json({'status' : 'ok', 'mensagem' : 'Listado os nomes do locais', 'data' : response.rows});
})
router.post('/', async (req, res) => {
    const { nome, bloco, descricao } = req.body;
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0 || bloco === 0) {
        return res.status(400).json({'status' : 'erro', 'mensagem' : 'O nome do local e o do bloco não podem ser vazios'});
    }
})


export default router;