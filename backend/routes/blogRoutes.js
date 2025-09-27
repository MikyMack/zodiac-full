const express = require('express');
const router = express.Router();
const Blog = require('../models/Blogs');
const cloudinary = require('../config/cloudinary');
const upload = require('../config/multer-config');

// CREATE a new blog
router.post('/createblog', upload.single('image'), async (req, res) => {
    try {
        let imageUrl = '';
        if (req.file) {
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: 'blog_images'
            });
            imageUrl = result.secure_url;
        }

        const {
            category,
            title,
            creator,
            description,
            moreDetails,
            highlights,
            seoTitle,
            seoDescription,
            seoKeywords,
            seoSlug
        } = req.body;

        const blog = new Blog({
            category,
            title,
            creator,
            description,
            moreDetails,
            highlights: highlights ? (Array.isArray(highlights) ? highlights : [highlights]) : [],
            image: imageUrl,
            seoTitle,
            seoDescription,
            seoKeywords: seoKeywords ? (Array.isArray(seoKeywords) ? seoKeywords : [seoKeywords]) : [],
            seoSlug
        });

        await blog.save();
        res.status(201).json({ success: true, blog });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// EDIT/UPDATE a blog
router.put('/editblog/:id', upload.single('image'), async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.status(404).json({ success: false, message: 'Blog not found' });
        }

        // If a new image is uploaded, upload to Cloudinary and update the image field
        if (req.file) {
            // Optionally: delete the old image from Cloudinary if you store public_id
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: 'blog_images'
            });
            blog.image = result.secure_url;
        }

        const {
            category,
            title,
            creator,
            description,
            moreDetails,
            highlights,
            seoTitle,
            seoDescription,
            seoKeywords,
            seoSlug
        } = req.body;

        if (category !== undefined) blog.category = category;
        if (title !== undefined) blog.title = title;
        if (creator !== undefined) blog.creator = creator;
        if (description !== undefined) blog.description = description;
        if (moreDetails !== undefined) blog.moreDetails = moreDetails;
        if (highlights !== undefined) blog.highlights = Array.isArray(highlights) ? highlights : [highlights];
        if (seoTitle !== undefined) blog.seoTitle = seoTitle;
        if (seoDescription !== undefined) blog.seoDescription = seoDescription;
        if (seoKeywords !== undefined) blog.seoKeywords = Array.isArray(seoKeywords) ? seoKeywords : [seoKeywords];
        if (seoSlug !== undefined) blog.seoSlug = seoSlug;

        await blog.save();
        res.json({ success: true, blog });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// DELETE a blog
router.delete('/deleteBlog/:id', async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.status(404).json({ success: false, message: 'Blog not found' });
        }

        // Optionally: delete the image from Cloudinary if you store public_id
        // If you want to delete, you need to extract public_id from the URL
        if (blog.image) {
            const matches = blog.image.match(/\/blog_images\/(.+)\./);
            if (matches && matches[1]) {
                const publicId = `blog_images/${matches[1]}`;
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (cloudinaryError) {
                    console.error('Error deleting image from Cloudinary:', cloudinaryError);
                }
            }
        }

        await Blog.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Blog deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
