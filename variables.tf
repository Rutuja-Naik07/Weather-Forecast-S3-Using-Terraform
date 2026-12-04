variable "aws_region" {
  description = "AWS region in which to create the S3 bucket."
  type        = string
  default     = "ap-south-1"
}

variable "bucket_name_prefix" {
  description = "Lowercase S3 bucket name prefix. A random suffix is added for global uniqueness."
  type        = string
  default     = "weather-forecast-site"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$", var.bucket_name_prefix))
    error_message = "Use a lowercase S3-compatible prefix with letters, numbers, and hyphens (3 to 32 characters)."
  }
}