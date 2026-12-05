const asyncHandler = require("express-async-handler");
const Contact = require("../models/contactModel");
// @des Get all contacts
// @route Get /api/contacts
// @access private

const getContacts = asyncHandler(async (req, res) =>{
    const contacts = await Contact.find({ user_id: req.user.id });
    res.status(200).json(contacts);
});

// @des create new contact 
// @route POST /api/contacts
// @access private
const CreateContact = asyncHandler(async (req, res) =>{
    console.log("The request body is :", req.body);
    const { name, email, phone } = req.body;
    if(!name || !email || !phone){
        res.status(400);
        throw new Error("All fields are mandatory");
    }
    const contact = await Contact.create({
        name,
        email,
        phone,
        user_id: req.user.id
    });

    res.status(201).json(contact);
});

// @des Get contact 
// @route GET /api/contacts/:id
// @access private

const getContact = asyncHandler(async (req, res) =>{
    const contact = await Contact.findById(req.params.id);
    if(!contact){
        res.status(404);
        throw new Error("Contact not found");
    }
    if (contact.user_id.toString() !== req.user.id){
        res.status(403);
        throw new Error("User don't have permission to view other user contacts");
    }
    res.status(200).json(contact);

});

// @des Update contact 
// @route PUT /api/contacts/:id
// @access private
const updateContact = asyncHandler(async (req, res) =>{
    const contact = await Contact.findById(req.params.id);
    if(!contact){
        res.status(404);
        throw new Error("Contact not found");
    }

    if (contact.user_id.toString() !== req.user.id){
        res.status(403);
        throw new Error(" User Don't have permission to update other user contacts");
    }

    // Only allow the editable fields, so user_id can't be reassigned.
    const { name, email, phone } = req.body;
    const updatedContact = await Contact.findByIdAndUpdate(
        req.params.id,
        { name, email, phone },
        { new: true, runValidators: true }
    );

    res.status(200).json(updatedContact);
});

// @des Delete contact 
// @route DELETE /api/contacts/:id
// @access private


const deleteContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
        res.status(404);
        throw new Error("Contact not found");
    }

    if (contact.user_id.toString() !== req.user.id){
        res.status(403);
        throw new Error(" User Don't have permission to delete other user contacts");
    }
    await Contact.deleteOne({ _id: req.params.id}) ;

     // Use contact.remove() to remove the specific contact
    res.status(200).json(contact);
});


module.exports = { 
    getContacts, 
    CreateContact, 
    getContact,  
    updateContact, 
    deleteContact,
    
};