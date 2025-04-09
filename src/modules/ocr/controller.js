const Tesseract = require('tesseract.js');
const Joi = require('joi');
const { success, error } = require('../../utils/responses');

const maxImageSize = 67108864; // 64MB

const imageSchema = Joi.object({
    imgs: Joi.array().max(10).items(({
        id: Joi.string().min(1).max(20).required(),
        data: Joi.binary().encoding('base64').max(maxImageSize).required(),
    })).required(),
}).required();

const scheduler = Tesseract.createScheduler();

/** @param {Tesseract.ImageLike} image */
async function ocr_detect(image)
{
    const n = scheduler.getNumWorkers();
    if (n < 4 && scheduler.getQueueLen() >= n)
    {
        scheduler.addWorker(await Tesseract.createWorker('spa'));
    }

    return await scheduler.addJob('recognize', image);
}

async function recognize_imgs(req,res)
{
    const validation = imageSchema.validate(req.body);

    if (validation.error)
    {
        error(req,res,validation.error.details[0].message,400);
        return;
    }

    /** @type {Array} */
    const imgs = validation.value.imgs;
    const jobs = await Promise.all(imgs.map(async (img) => {
        const job = await ocr_detect(img.data);
        return {
            id: img.id,
            text: job.data.text,
            confidence: job.data.confidence,
        };
    }));

    success(req, res, { imgs: jobs });
}

module.exports={recognize_imgs};
