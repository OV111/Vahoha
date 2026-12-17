// Only Cloudinary upload URLs carry "/upload/"; any other URL comes back unchanged.
export const cloudinaryUrl = (url, transform) => url.replace("/upload/", `/upload/${transform}/`);

export const avatarUrl = (url, size) => cloudinaryUrl(url, `w_${size},h_${size},c_fill,f_auto,q_auto`);
