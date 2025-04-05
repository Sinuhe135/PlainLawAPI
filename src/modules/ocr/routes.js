const express = require('express');
const router = express.Router();
const controller = require('./controller.js');

router.post('/recognize_imgs', async (req,res) =>{
    await controller.recognize_imgs(req,res);
});

module.exports = router;
