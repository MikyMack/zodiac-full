const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
    category: { type: String, required: true },
    title: { type: String, required: true },
    creator: { type: String, required: true },
    date: { type: Date, default: Date.now },
    description: { type: String, required: true },
    moreDetails: { type: String },
    highlights: [{ type: String }],
    image: { type: String },
    seoTitle: { type: String },
    seoDescription: { type: String },
    seoKeywords: [{ type: String }],
    seoSlug: { type: String, unique: true, sparse: true }
});

const Blog = mongoose.model('Blog', blogSchema);

module.exports = Blog;
