import { v2 as cloudinary } from 'cloudinary';

/**
 * Cloudinary configuration and utility functions
 */

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Uploads an image to Cloudinary
 * @param file - File buffer or path
 * @param folder - Cloudinary folder name
 * @returns Promise with upload result
 */
export const uploadImage = async (file: any, folder: string = 'prompts') => {
    try {
        const result = await cloudinary.uploader.upload(file, {
            folder: `ai-prompt-marketplace/${folder}`,
            transformation: [
                { width: 800, height: 600, crop: 'fill', quality: 'auto' }
            ]
        });
        return result;
    } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw new Error('Failed to upload image');
    }
};

/**
 * Deletes an image from Cloudinary
 * @param publicId - Cloudinary public ID
 * @returns Promise with deletion result
 */
export const deleteImage = async (publicId: string) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Cloudinary delete error:', error);
        throw new Error('Failed to delete image');
    }
};

export default cloudinary;