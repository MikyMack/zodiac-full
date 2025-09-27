require('dotenv').config({ path: './backend/.env' });
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const cloudinary = require('./config/cloudinary');
const upload = require('./config/multer-config');

// Routes
const authRoutes = require('./routes/authRoutes');
const blogRoutes = require('./routes/blogRoutes');

const authMiddleware = require('./middleware/auth');

// Controllers
const authController = require('./controllers/authController');

// Models
const Testimonial = require('./models/Testimonial');
const ClientReview = require('./models/ClientReview');
const Project = require('./models/Project');
const Blog = require('./models/Blogs');

const app = express();

// Static files
app.use(express.static(path.join(__dirname, '../assets')));

// EJS setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Body parsing middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session setup
app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })
    })
);

// Routes setup
app.use('/api/auth', authRoutes);
app.use('/blog', blogRoutes);

// Testimonial Routes
// Create new testimonial
app.post('/api/testimonials', upload.single('image'), async (req, res) => {
    try {
        const { name, description } = req.body;
        let profilePicture = '';

        if (req.file) {
            const result = await cloudinary.uploader.upload(req.file.path);
            profilePicture = result.secure_url;
        }

        const testimonial = new Testimonial({
            name,
            description,
            profilePicture,
            listed: true
        });

        await testimonial.save();
        res.status(201).json({ success: true, testimonial });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get all testimonials
app.get('/api/testimonials', async (req, res) => {
    try {
        const testimonials = await Testimonial.find();
        res.json(testimonials);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Toggle testimonial listing status
app.put('/api/testimonials/:id/toggle-listing', async (req, res) => {
    try {
        const testimonial = await Testimonial.findById(req.params.id);
        if (!testimonial) {
            return res.status(404).json({ message: 'Testimonial not found' });
        }
        testimonial.listed = !testimonial.listed;
        await testimonial.save();
        res.json({ success: true, listed: testimonial.listed });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Update testimonial
app.put('/api/testimonials/:id', upload.single('image'), async (req, res) => {
    try {
        const { name, description } = req.body;
        let updateData = { name, description };

        if (req.file) {
            const result = await cloudinary.uploader.upload(req.file.path);
            updateData.profilePicture = result.secure_url;
        }

        const testimonial = await Testimonial.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!testimonial) {
            return res.status(404).json({ message: 'Testimonial not found' });
        }

        res.json(testimonial);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete testimonial
app.delete('/api/testimonials/:id', async (req, res) => {
    try {
        const testimonial = await Testimonial.findByIdAndDelete(req.params.id);
        if (!testimonial) {
            return res.status(404).json({ message: 'Testimonial not found' });
        }
        res.json({ message: 'Testimonial deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Client Review Routes
// Create new review
app.post('/api/client-reviews', async (req, res) => {
    try {
        const { name, description, rating } = req.body;
        const clientReview = new ClientReview({
            name,
            description,
            rating,
            listed: true
        });
        await clientReview.save();
        res.status(201).json({ success: true, clientReview });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get all reviews
app.get('/api/client-reviews', async (req, res) => {
    try {
        const reviews = await ClientReview.find();
        res.json(reviews);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Toggle review listing status
app.put('/api/client-reviews/:id/toggle-listing', async (req, res) => {
    try {
        const review = await ClientReview.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }
        review.listed = !review.listed;
        await review.save();
        res.json({ success: true, listed: review.listed });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Update review
app.put('/api/client-reviews/:id', async (req, res) => {
    try {
        const { name, description, rating } = req.body;
        const updatedReview = await ClientReview.findByIdAndUpdate(
            req.params.id,
            { name, description, rating },
            { new: true }
        );
        if (!updatedReview) {
            return res.status(404).json({ message: 'Review not found' });
        }
        res.json(updatedReview);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete review
app.delete('/api/client-reviews/:id', async (req, res) => {
    try {
        const review = await ClientReview.findByIdAndDelete(req.params.id);
        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }
        res.json({ message: 'Review deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Project Routes
app.post('/create-projects', upload.array('images', 4), async (req, res) => {
    try {
        const { title, description, price } = req.body;
        const imageUrls = [];

        // Upload images to Cloudinary
        for (const file of req.files) {
            const result = await cloudinary.uploader.upload(file.path);
            imageUrls.push(result.secure_url);
        }

        const project = new Project({
            title,
            description,
            price,
            images: imageUrls
        });

        await project.save();
        res.status(201).json({ success: true, project });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/projects', async (req, res) => {
    try {
        const projects = await Project.find();
        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.get('/api/projects/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.put('/api/projects/:id/toggle-listing', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Toggle the isListed status
        project.listed = !project.listed;
        await project.save();

        res.json({ 
            success: true, 
            message: `Project ${project.listed ? 'listed' : 'unlisted'} successfully`,
            listed: project.listed 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/projects/:id', upload.array('images', 4), async (req, res) => {
    try {
        const { title, description, price } = req.body;
        let imageUrls = [];

        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const result = await cloudinary.uploader.upload(file.path);
                imageUrls.push(result.secure_url);
            }
        }

        const updateData = {
            title,
            description,
            price,
            ...(imageUrls.length > 0 && { images: imageUrls })
        };

        const project = await Project.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        res.json(project);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.delete('/api/projects/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        // Delete images from Cloudinary
        for (const imageUrl of project.images) {
            // Extract public_id from the Cloudinary URL
            const matches = imageUrl.match(/\/project_images\/(.+)\./);
            if (matches && matches[1]) {
                const publicId = `project_images/${matches[1]}`;
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (cloudinaryError) {
                    console.error('Error deleting image from Cloudinary:', cloudinaryError);
                }
            }
        }
        // Delete the project from the database
        await Project.findByIdAndDelete(req.params.id);
        res.json({ message: 'Project and associated images deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Home route
app.get('/', async (req, res) => {
    try {

        const projects = await Project.find({ listed: true })
            .sort({ createdAt: -1 })
            .limit(4);

        const reviews = await ClientReview.find({})
            .sort({ createdAt: -1 });

        res.render('index', {
            title: 'Home',
            projects,
            reviews
        });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});
app.get('/about', async (req, res) => {
    try {
        const projects = await Project.find({ listed: true })
            .sort({ createdAt: -1 })
            .limit(4);

        const testimonials = await ClientReview.find({})
            .sort({ createdAt: -1 });

        res.render('about', { title: 'About Us', projects, testimonials });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});
app.get('/contact', (req, res) => {
    res.render('contact', { title: 'Contact Us' });
});


// Blogs list with pagination, latest first
app.get('/blogs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 9;
        const skip = (page - 1) * limit;

        const [blogs, total] = await Promise.all([
            Blog.find({})
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Blog.countDocuments({})
        ]);

        const totalPages = Math.ceil(total / limit);

        res.render('blogs', {
            title: 'Blogs',
            blogs,
            currentPage: page,
            totalPages
        });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});

// Blog details by title, plus related blogs
app.get('/blogs/:title', async (req, res) => {
    try {
        const blogTitle = req.params.title;
       
        const blog = await Blog.findOne({ title: { $regex: new RegExp('^' + blogTitle + '$', 'i') } });
        if (!blog) {
            return res.status(404).render('404', { message: 'Blog not found' });
        }
        const relatedBlogs = await Blog.find({
            _id: { $ne: blog._id },
            category: blog.category
        })
        .sort({ createdAt: -1 })
        .limit(3);

        res.render('blogDetails', { blog, relatedBlogs });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});
app.get('/projects', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 9;
        const skip = (page - 1) * limit;

        const [projects, total] = await Promise.all([
            Project.find({ listed: true })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Project.countDocuments({ listed: true })
        ]);

        const totalPages = Math.ceil(total / limit);

        res.render('projects', {
            title: 'Projects',
            projects,
            currentPage: page,
            totalPages
        });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});

app.get('/project-details/:title', async (req, res) => {
    try {
        const projectTitle = req.params.title;
   
        const project = await Project.findOne({ title: { $regex: new RegExp('^' + projectTitle + '$', 'i') } });
        if (!project) {
            return res.status(404).render('404', { message: 'Project not found' });
        }

   
        const relatedProjects = await Project.find({
            _id: { $ne: project._id },
            listed: true
        })
        .sort({ createdAt: -1 })
        .limit(3);

        res.render('projectDetails', { project, relatedProjects });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});


app.get('/login', (req, res) => {
    res.render('login', { title: 'Admin Login' }); 
});
app.get('/admin-dashboard',authMiddleware, (req, res) => {
    if (req.session && req.session.user) {
        res.render('admin-dashboard', { title: 'Admin dashboard' });
    } else {
        res.redirect('/login');
    }
});
app.get('/admin-testinomials', (req, res) => {
    res.render('admin-testinomials', { title: 'admin-testinomials' }); 
});
app.get('/admin-blogs', async (req, res) => {
    try {
        const blogs = await require('./models/Blogs').find().sort({ createdAt: -1 });
        res.render('admin-blogs', { title: 'Admin Blogs', blogs });
    } catch (error) {
        res.status(500).render('500', { message: error.message });
    }
});
app.get('/admin-reviews', (req, res) => {
    res.render('admin-reviews', { title: 'admin-reviews' }); 
});

app.get('/logout', authController.logout);

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).send('File size exceeds the limit of 5 MB');
        }
    } else if (err.message === 'Only image files are allowed!') {
        return res.status(400).send('Only image files are allowed!');
    }
    next(err);
});

module.exports = app;
