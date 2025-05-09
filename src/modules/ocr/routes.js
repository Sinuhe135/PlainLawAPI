const express = require('express');
const router = express.Router();
const controller = require('./controller.js');
const {requireLoggedIn} = require('../../jsonWebToken/middleware.js');

router.post('/recognize_imgs', requireLoggedIn, async (req,res) =>{
    await controller.recognize_imgs(req,res);
});

module.exports = router;
