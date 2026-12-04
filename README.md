# Weather Forecast Website — AWS S3 + Terraform

A static weather dashboard hosted on an Amazon S3 website endpoint. Terraform creates the bucket, enables website hosting, configures public read access, and uploads the website files.

## Architecture

Browser → S3 static website → Open-Meteo public weather API

The frontend uses Open-Meteo's geocoding and forecast APIs. No API key is required for this demo.

## Prerequisites

- An AWS account
- AWS CLI installed and configured
- Terraform >= 1.5
- An IAM identity allowed to create/manage S3 buckets, bucket policies, website configuration and objects, plus use the AWS provider

Configure credentials (choose one method):

```bash
aws configure
aws sts get-caller-identity
```

Never put AWS access keys in Terraform files or commit them to Git.

## Project files

```text
weather-forecast-s3-terraform/
├── versions.tf
├── variables.tf
├── main.tf
├── outputs.tf
├── terraform.tfvars.example
├── .gitignore
└── website/
    ├── index.html
    ├── style.css
    └── app.js
```

## Deploy

Run these commands from this project directory:

```bash
# 1. Copy the example variable file
cp terraform.tfvars.example terraform.tfvars

# 2. Download provider plugins and initialize Terraform
terraform init

# 3. Check Terraform configuration formatting
terraform fmt -recursive

# 4. Validate the configuration
terraform validate

# 5. Preview the AWS resources Terraform will create
terraform plan

# 6. Create the S3 bucket, configure hosting, and upload website files
terraform apply
```

Type `yes` when Terraform asks for confirmation.

After deployment, Terraform prints `website_endpoint`. Open that HTTP address in your browser.

## Update the website

Edit files under `website/`, then run:

```bash
terraform plan
terraform apply
```

Terraform detects changed file contents and uploads the updated objects.

## Destroy everything

When you no longer need the demo:

```bash
terraform destroy
```

Type `yes` to confirm. `force_destroy = true` allows Terraform to delete the bucket and its objects. This is destructive; make sure the bucket contains no data you need.

## Important security note

This learning project makes the S3 bucket publicly readable so the S3 website endpoint can serve the page. The S3 website endpoint uses HTTP, not HTTPS. Do not use this public-bucket pattern for sensitive or production content.

For production, keep S3 Block Public Access enabled and serve the private bucket through Amazon CloudFront with Origin Access Control (OAC), HTTPS, and an appropriate cache policy.

## Troubleshooting

- **AccessDenied:** Check the AWS identity and its IAM permissions. Also check whether an AWS Organizations policy or account-level controls prevent public bucket policies.
- **Bucket name already exists:** The random suffix normally avoids collisions. If needed, change `bucket_name_prefix` in `terraform.tfvars`.
- **Website returns 403:** Confirm the bucket policy and public-access-block settings were applied, and check that `index.html` was uploaded.
- **Website changes do not appear:** Run `terraform apply`, then hard-refresh the browser.
- **Weather data does not load:** Check your internet connection and browser developer console. The browser must be able to reach `geocoding-api.open-meteo.com` and `api.open-meteo.com`.

## Cost

S3 storage and requests may incur AWS charges, even for a small demo. Delete the resources with `terraform destroy` when finished.
