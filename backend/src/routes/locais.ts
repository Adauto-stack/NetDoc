import { Router } from 'express';
import pool from '../db';
const router = Router();

router.get('/locais', async(req, res) =>{
    const result = await pool.query('SELECT COUNT(*) FROM locais ORDER BY bloco, nome')
    res.json({'status' : 'ok', 'data' : result.rows[0].count})
})

router.post('/locais', (req, res) => {
    res.status(201).json({
        messagem : 'Local criado com sucesso',
    })
})

export default router;