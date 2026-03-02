"use server";

import {
  createBlog as createBlogBase,
  deleteBlog as deleteBlogBase,
  updateBlog as updateBlogBase,
} from "../blogs/actions";

export async function createBlog(formData: FormData) {
  return createBlogBase(formData);
}

export async function updateBlog(
  prevState: Parameters<typeof updateBlogBase>[0],
  formData: FormData
) {
  return updateBlogBase(prevState, formData);
}

export async function deleteBlog(formData: FormData) {
  return deleteBlogBase(formData);
}
