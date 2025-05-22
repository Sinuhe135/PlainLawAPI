const Tesseract = require('tesseract.js');
const Joi = require('joi');
const {OpenAI} = require("openai");
const { fileTypeFromBuffer, FileTypeResult } = require('file-type');
const { success, error } = require('../../utils/responses');
const pLimit = require('p-limit').default;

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

const allowedImageTypes = ['image/png', 'image/jpeg', 'image/gif'];

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

async function ocr_chatgpt_(image, fileType)
{
    if (!allowedImageTypes.includes(fileType.mime))
    {
        throw new Error('tipo de imagen invalido');
    }

    const b64 = image.toString('base64');
    const base64 = `data:${fileType.mime};base64,${b64}`;

    const ocrPrompt = 'Extrae el unicamente el texto legible por humanos dentro de la imagen, aún si el texto está truncado. Indica titulos como "subtitulo - Texto va aquí". Corrige saltos de líneas evidentes y errores menores de puntiación, pero **NO hagas otra clase de modificaciones** el contenido original que no te indique. No añadas comentarios. Reporta la confianza del OCR como "confidence: [0-100]", seguido de "status: ok" o "status: error" en la segunda linea. El texto resultante de la imagen o del error sigue después.';

    const completion = await openai.chat.completions.create({
        model: "o4-mini",
        messages: [
            { role: "system", content: ocrPrompt },
            {
                type: 'input_image',
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: {url: base64}
                    },
                ],
            },
        ],
    });

    const text = completion.choices[0].message.content;

    return {data: {text: text, confidence: 90}};
}

var ocr_chatgpt_in_flight = 0;

const api_limit = pLimit(5);

/**
 * @param {Buffer} image
 * @param {FileTypeResult} fileType
 */
async function ocr_chatgpt(image, fileType)
{
    return await api_limit(async () => await ocr_chatgpt_(image, fileType));
}

async function recognize_imgs(req,res)
{
    const validation = imageSchema.validate(req.body);

    if (validation.error)
    {
        error(req,res,validation.error.details[0].message,400);
        return;
    }

    /** @type {Array<{id: int, data: Buffer}>} */
    const imgs_ = validation.value.imgs;

    /** @type {Array<{id: int, data: Buffer, fileType: FileTypeResult}>} */
    const imgs = await Promise.all(imgs_.map(i => fileTypeFromBuffer(i.data).then(fileType => {
            i.fileType = fileType;
            return i;
    })));

    if (!imgs.every(i => allowedImageTypes.includes(i.fileType.mime)))
    {
        error(req, res, 'Un archivo no es una imagen', 400);
        return;
    }

    const jobs = await Promise.all(imgs.map(api_limit(async (img) => {
        const job = await ocr_chatgpt(img.data, img.fileType);
        return {
            id: img.id,
            text: job.data.text,
            confidence: job.data.confidence,
        };
    })));

    success(req, res, { imgs: jobs });
}

module.exports={recognize_imgs};
