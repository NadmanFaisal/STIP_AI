<div align="center">


<h1>STIP - Stockholm Transit Intelligence Platform</h1>
  <h3>
    Predict. Plan. Move.
  </h3>

  <img src="assets/stip-trailer.jpg" alt="logo" width="auto" height="auto" />

</div>

<br />

----

## Table of Contents

1. [STIP - Stockholm Transit Intelligence Platform](https://git.chalmers.se/courses/dit826/2025/team8)
2. [Project Description](#project-description)
3. [Technology](#technology)
4. [Installation and Usage](#installation-usage)
   - [Getting started](#getting-started)
5. [Software Architecture](#software-architecture)
6. [Authors and acknowledgment](#authors-and-acknowledgements")
   - [Development Team](#development-team)

## <a id="project-description"></a>Project Description

**STIP – Stockholm Transit Intelligence System** is a data-intensive, AI-driven system designed to improve public transport travel in Stockholm by combining traditional route planning with intelligent delay prediction. Unlike conventional journey planners that assume services run according to schedule, STIP acknowledges that delays are a regular part of everyday commuting and uses historical data, real-time data and machine learning to estimate how reliable a planned trip is likely to be.

The system integrates with public transit data sources provided through the [TrafikLab platform](https://www.trafiklab.se/sv/) (including ResRobot APIs) to retrieve routes, stops, lines, directions, and scheduled travel times. When a user searches for a trip, STIP provides possible options, including walking segments, bus routes, transfers, and total travel time. On top of this baseline route information, STIP applies machine-learning models trained on historical delay data to predict potential delays for relevant bus segments.

STIP also supports user accounts and personalization. Registered users can save favorite stops, routes, or recurring trips that reflect their regular travel patterns. This enables the system to deliver more relevant information, such as highlighting predicted delays that affect a user’s typical commute rather than showing generic disruptions. In addition, the system can monitor saved travel patterns and trigger notifications when significant delays are expected.

STIP is implemented as a microservice-based system deployed on Google Kubernetes Engine. The frontend communicates with backend services via RESTful HTTP through load balancers, while background monitoring and notifications are handled asynchronously using RabbitMQ. Persistent data storage is maintained in service-specific databases backed by Postgres, and the architecture supports training and retraining multiple machine-learning model versions, enabling continuous improvement as new data becomes available.

Overall, STIP aims to make public transport travel in Stockholm more predictable and transparent by helping users not only choose a route, but also understand how reliable that route is likely to be. Official schedules rarely match reality. STIP helps commuters leave at the right time, avoid missed connections, and reduce stress: **saving minutes every day.**

## <a id="technology"></a>Technology

To be further developed

## <a id="installation-usage"></a>Installation and Usage

To be further developed

### <a id="backend"></a> Backend

To create  the virtual environment, use the following command from the root of your project:
```
python3.12 -m venv .venv

```

Activate the virtual environment using the following command:
```
source .venv/bin/activate
```

For Windows:-

```
.\.venv\Scripts\Activate.ps1
```

Make sure to install project dependencies regularly as follows:
```
pip install pipreqs
pip install -r requirements.txt
```
> [!note]
> If you are in Windows, start with ``` python -m pip ... ```

Make sure to create the requirements.txt frequently using the following command:
```
pip3 freeze > requirements.txt
```

To run the backend server on both Linux/Windows:
```
python manage.py runserver
```

### <a id="frontend"></a> Frontend

#### Installation

Install the dependencies:

```bash
npm install
```

#### Development

Start the development server:

```bash
npm run dev
```

Your application will be available at `http://localhost:5173`.

#### Building for Production

Create a production build:

```bash
npm run build
```

## <a id="deployment"></a> Deployment

### Docker Deployment

To build and run using Docker:

```bash
docker build -t stip .
docker run -p 3000:3000 stip
```

## <a id="software-architecture"></a>Software Architecture

To be decided upon and further developed

## <a id="authors-and-acknowledgements"></a>Authors and acknowledgment

#### <a id="development-team"></a>Development Team

* **Erik Nisbet** (@eriknis)

* **Fredrik Nilsson** (@fnilsson)

* **Martin Lidgren** (@marlidg)

* **Mohamed Taha Jasser** (@mohamedt)

* **Nadman Abdullah Bin Faisal** (@nadman)

* **Vaibhav Puram** (@puram)



    -------------------------------------------------------

    STIP - Stockholm Transit Intelligence Platform - DIT826 H25 - University of Gothenburg, Sweden