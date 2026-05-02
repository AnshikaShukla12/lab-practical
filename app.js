const express=require('express');
const mongoose=require('mongoose');
const shortiD=require('shortid');
const app=express();

app.use(express.json());
mongoose.connect("mongodb://127.0.0.1:27017/url-shortener")
    .then(() => console.log("MongoDB Connected"))
    .catch((err) => console.log("Mongo Error:", err));

const urlSchema = new mongoose.Schema({
    shortId: {
        type: String,
        required: true,
        unique: true,
    },
    redirectURL: {
        type: String,
        required: true,
    },
    visitHistory: [
        {
            timestamp: {
                type: Number,
            },
        },
    ],
}, 
{ timestamps: true });

const URL = mongoose.model("URL", urlSchema);
app.post("/shorturl", async (req, res) => {
    const body = req.body;

    if (!body.redirectURL) {
        return res.status(400).json({
            error: "URL is required",
        });
    }

    const shortID = shortid();

    await URL.create({
        shortId: shortID,
        redirectURL: body.redirectURL,
        visitHistory: [],
    });

    return res.json({
        shortId: shortID,
        shortURL: `http://localhost:${PORT}/${shortID}`,
    });
});

app.get("/:shortId", async (req, res) => {
    const shortId = req.params.shortId;

    const entry = await URL.findOneAndUpdate(
        { shortId },
        {
            $push: {
                visitHistory: {
                    timestamp: Date.now(),
                },
            },
        }
    );

    if (!entry) {
        return res.status(404).json({
            error: "Short URL not found",
        });
    }

    res.redirect(entry.redirectURL);
});

app.patch("/:shortId", async (req, res) => {
    const shortId = req.params.shortId;
    const { redirectURL } = req.body;

    if (!redirectURL) {
        return res.status(400).json({
            error: "New URL is required",
        });
    }

    const updated = await URL.findOneAndUpdate(
        { shortId },
        { redirectURL },
        { new: true }
    );

    if (!updated) {
        return res.status(404).json({
            error: "Short URL not found",
        });
    }

    return res.json({
        message: "URL updated successfully",
        data: updated,
    });
});

app.listen(PORT, () => {
    console.log(`Server started at PORT ${PORT}`);
});