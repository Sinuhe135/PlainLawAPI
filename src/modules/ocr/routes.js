const express = require('express');
const router = express.Router();
const controller = require('./controller.js');

router.post('/recognize_img', async (req,res) =>{
    await controller.recognize_img(req,res);
});

module.exports = router;
