const Tesseract = require('tesseract.js');
const Joi = require('joi');
const { success, error } = require('../../utils/responses');

const maxImageSize = 67108864; // 64MB

const imageSchema = Joi.object({
    img: Joi.binary().encoding('base64').max(maxImageSize).required(),
});

async function recognize_img(req,res)
{
    const validation = imageSchema.validate(req.body);

    if (validation.error)
    {
        response.error(req,res,validation.error.details[0].message,400);
        return;
    }

    const image = validation.value.img;
    
    const worker = await Tesseract.createWorker('spa');
    const job = await worker.recognize(image);
    const text = job.data.text;

    res.status(200);

    if (text === undefined || text === null || text == '')
    {
        error(req, res, 'Error al reconocer el texto', 400);
    }
    else
    {
        success(req, res, { text: text, confidence: job.data.confidence });
    }
}

module.exports={recognize_img};
