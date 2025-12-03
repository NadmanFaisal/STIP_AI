# Instructions 

## Requirements
- Python 3.12+
- Docker
- kubectl
- git
- venv

## Required Accounts & Access

### 1. Chalmers GitLab Account
Access to: git.chalmers.se/courses/dit826/2025/team8

### 2. GitLab Personal Access Token
- Go to GitLab Chalmers -> Settings -> Access tokens
- Create token with scopes: read_registry, write_registry
- Save the token securely, it cannot be seen again

## Local Development Setup

### Preparation
Use .env files at the root of each service in the backend. (Take a look at settings.py in each service to get an understanding of what you need) <br>
Run migrations for each service:  `python manage.py migrate` <br>
Run this once in polling_service: `python manage.py load_gtfs_static` <br>

### Start RabbitMQ
`docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management` <br>

### Run all services on different terminals/ports
`cd service_name`<br>
`source .venv/bin/activate`<br>
`python manage.py runserver 800X`<br>

### Test locally
#### 1. Create a user via API or Django admin
- Use a real email to check that notifications work
#### 2. Create a favorite stop with:
- Current day in days_of_week (e.g., ["MON", "TUE"])
- Time window including current time
- Valid `stop_id`, `route_id`, `direction_id`
- You can query the db in polling service to find this
#### 3. Watch the logs - you should see:
- Polling service: "Published event for user X"
- Notification service: "Email sent to user@email.com"
- Email sent to user email (if it is real)

## Kubernetes Deployment
#### 1. Open terminal and run: 
`docker login registry.git.chalmers.se`
- Username: your-cid (e.g., johndoe)
- Password: your-gitlab-personal-access-token

#### 2. Configure Secrets (and ConfigMaps if needed)
Inside team8/k8s there should be a secrets.yaml file which should be gitignored. Update the template to create your own and rename it.

####  3. Build and push docker images
Do this for all services (polling, notification too), replace names with corresponding ones in all commands
- `cd user_service` 
-  `build -t registry.git.chalmers.se/courses/dit826/2025 team8/user-service:latest .`
- `docker push registry.git.chalmers.se/courses/dit826/2025/team8/user-service:latest`

#### 4. Create Kubernetes Registry Secret
In a terminal run: <br>
`kubectl create secret docker-registry regcred \`<br>
  `--docker-server=registry.git.chalmers.se \`<br>
  `--docker-username=YOUR_CID \`<br>
  `--docker-password=YOUR_GITLAB_TOKEN` <br>
  If it doesnt work, try doing it in one line without slashes


#### 5. Deploy to Kubernetes
##### From project root
`kubectl apply -f k8s/secret.yaml`<br>
`kubectl apply -f k8s/configmap.yaml`<br>
`kubectl apply -f k8s/rabbitmq.yaml`<br>
`kubectl apply -f k8s/user-service-k8s.yaml`<br>
`kubectl apply -f k8s/polling-service.yaml`<br>
`kubectl apply -f k8s/notification-service.yaml`<br>


#### 6. Verify deployment
`kubectl get pods`

#### 7. Load GTFS Static Data 

Find a polling service pod name <br>
`kubectl get pods | grep polling-service`

Load static data (once!) <br>
`kubectl exec -it polling-service-xxxxx-xxxxx -- python manage.py load_gtfs_static`

#### 8. Get user service URL
`kubectl get service user-service-loadbalancer` <br>
Note the EXTERNAL-IP - this is your API endpoint

## Testing the system (polling and notifications)
### 1. Enter Test Mode:
Find the configmap in /k8s/ dir <br>
Change: TEST_MODE: "false" → TEST_MODE: "true".<br>
Run: `kubectl apply -f k8s/configmap.yaml` to apply <br>

Doing this makes the program NOT hit the API, wasting calls (important)

### 2. Restart polling service: <br>
`kubectl rollout restart deployment/polling-service`

### 3. Test a favorite stop/route to get notification: <br>
Use Postman or whatever floats your boat.

`POST http://{external_ip}/api/favorites/`<br>
`Authorization: Bearer YOUR_JWT_TOKEN `<br>

Example of a valid entry that would result in a notification 
email: <br>

{<br>
  "stop_id": 9021001000101000,<br>
  "stop_name": "Stavsnäs",<br>
  "route_id": "9011001000100000",<br>
  "route_short_name": "1",<br>
  "route_long_name": "",<br>
  "direction_id": 1,<br>
  "direction_name": "",<br>
  "window_start": "00:00:00",<br>
  "window_end": "23:59:59",<br>
  "days_of_week": ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]<br>
}

### 4. Watch the logs of polling and notification services: <br>
`kubectl logs -f deployment/polling-service`<br>
`kubectl logs -f deployment/notification-service`<br>

And check your email, of course


## IMPORTANT!
### Stop the polling service after testing, otherwise API will be used up and you will get spammed emails

Command: <br>
`kubectl scale deployment/polling-service --replicas=0` <br>
You can scale it back up again with the same command, but set replicas to 1

### Note
ml-service and travel-planner is not yet setup for kubernetes, so they are not included in this guide <br>
Eventually these services will have to be setup as well