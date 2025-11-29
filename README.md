<div align="center">

  <img src="assets/images/placeholder_logo.png" alt="logo" width="450" height="auto" />
  <h1>STIP - Swedish Transport Intelligence Platform</h1>

  <h3>
    Predict. Plan. Move.
  </h3>

</div>

<br />

----

## Table of Contents

1. [STIP - Swedish Transport Intelligence Platform](https://git.chalmers.se/courses/dit826/2025/team8)
2. [Project Description](#project-description)
3. [Technology](#technology)
4. [Installation and Usage](#installation-usage)
   - [Getting started](#getting-started)
5. [Software Architecture](#software-architecture)
6. [Authors and acknowledgment](#authors-and-acknowledgements")
   - [Development Team](#development-team)

## <a id="project-description"></a>Project Description

**STIP** ingests public transport feeds (starting with Västtrafik, then Stockholm/SL and Skånetrafiken) and predicts actual arrival times, not just the timetable. Users will see “+7 min late (85% confidence)”, get route options with realistic ETAs, and can subscribe to delay notifications for their commute.

Official schedules rarely match reality. **STIP** helps commuters leave at the right time, avoid missed connections, and reduce stress: saving minutes every day.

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

    STIP - Swedish Transport Intelligence Platform - DIT826 H25 - University of Gothenburg, Sweden