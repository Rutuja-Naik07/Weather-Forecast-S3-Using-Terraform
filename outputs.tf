output "bucket_name" {
  description = "Name of the created S3 bucket."
  value       = aws_s3_bucket.website.bucket
}

output "website_endpoint" {
  description = "Public HTTP endpoint for the S3 static website."
  value       = "http://${aws_s3_bucket_website_configuration.website.website_endpoint}"
}

output "aws_region" {
  value = var.aws_region
}
