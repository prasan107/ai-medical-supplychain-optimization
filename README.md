# 🏥 AI-Based Framework for Optimizing Ripple Effects in Healthcare Supply Chains

> **Published in:** International Journal of Science, Engineering and Management (IJSEM), Volume 12, Issue 12, December 2025  
> **Authors:** Yogesh Kumar B, Murugavelrajan D, Prasannaraj S, Surendhiran S  
> **Institution:** Department of Artificial Intelligence and Data Science, SRM Vallianmai Engineering College, India

---

## 📌 Overview

The **Supply Chain Orchestrator** is an AI-driven platform that continuously monitors and optimizes healthcare supply chains in real time. It predicts disruptions, simulates ripple effects, and recommends proactive measures to ensure uninterrupted delivery of critical medical supplies such as ventilators, PPE kits, and essential drugs.

Traditional supply chain management relies on manual forecasting and reactive logistics — this system replaces that with intelligent, proactive decision-making powered by machine learning and network analysis.

---

## ✨ Key Features

- 🔮 **Demand Forecasting** — ARIMA, LSTM, and Linear Regression for 7-day equipment predictions
- ⚠️ **Disruption Prediction** — Random Forest ensemble for early warning detection
- 🌐 **Ripple Effect Simulation** — Network graph analysis to measure cascading supply chain impacts
- 📊 **Real-Time Dashboard** — Interactive React + D3.js visualization with live updates
- 🔔 **Automated Alerts** — Push notifications with severity scores when disruption thresholds are breached
- 🤖 **Auto Model Retraining** — AI models retrain automatically on startup with new data
- 🔄 **Smart Caching** — 30-second TTL cache for optimized API performance

---

## 🛠️ Tech Stack

### Backend
| Layer | Technology |
|---|---|
| Framework | Django 6.0 + Django REST Framework |
| AI / ML | scikit-learn, statsmodels (ARIMA), numpy, pandas |
| Graph Analysis | NetworkX |
| Task Queue | Celery + Redis |
| Authentication | JWT (djangorestframework-simplejwt) |
| Database | SQLite (dev) / PostgreSQL (prod) |

### Frontend
| Layer | Technology |
|---|---|
| Framework | React + Vite |
| Visualization | D3.js / Recharts |
| UI Components | Lucide React |
| HTTP Client | Axios |

---

## 📁 Project Structure

```
ai-medical-supplychain-optimization/
├── backend/
│   ├── backend/              # Django project settings & URLs
│   ├── supplychain/          # Core supply chain app
│   │   ├── models.py         # Database models
│   │   ├── views.py          # API views
│   │   ├── urls.py           # URL routing
│   │   ├── orchestration_logic.py   # AI orchestration engine
│   │   └── orchestration_views.py  # Orchestration API endpoints
│   ├── ai_service/           # AI & ML models
│   │   └── optimizer.py      # SupplyChainOptimizer (ARIMA, RF, etc.)
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/       # React UI components
│   │   ├── pages/            # Dashboard pages
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── requirements.txt           # Python dependencies
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- Git

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/ai-medical-supplychain-optimization.git
cd ai-medical-supplychain-optimization
```

### 2. Backend Setup

```powershell
# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install all Python dependencies
pip install -r requirements.txt

# Run database migrations
cd backend
python manage.py migrate

# (Optional) Seed sample data
python manage.py seed_data

# Start the backend server
python manage.py runserver
```

Backend runs at: **http://127.0.0.1:8000**

---

### 3. Frontend Setup

Open a **new terminal**:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## 📦 Python Dependencies

```
django==6.0.3
djangorestframework==3.17.1
django-cors-headers==4.9.0
django-filter==25.2
djangorestframework-simplejwt==5.5.1
numpy==2.4.4
pandas==3.0.1
scikit-learn==1.8.0
scipy==1.17.1
statsmodels==0.14.6
networkx==3.6.1
celery==5.6.3
redis==7.4.0
requests==2.33.1
pillow==12.1.1
```

Full list available in [`requirements.txt`](./requirements.txt).

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/orchestration-dashboard/` | Main AI dashboard data |
| GET | `/api/notifications/` | Fetch all supply chain alerts |
| POST | `/api/notifications/{id}/acknowledge/` | Acknowledge a notification |
| POST | `/api/notifications/mark_all_read/` | Mark all notifications as read |

---

## 🧠 AI Models

### 1. Demand Forecasting
- **Models:** ARIMA, LSTM, Linear Regression
- **Output:** 7-day demand predictions with trend analysis
- **Purpose:** Anticipate equipment needs based on historical patterns

### 2. Disruption Prediction
- **Model:** Random Forest Ensemble
- **Output:** Probability scores (0–1) for disruption likelihood
- **Purpose:** Early warning detection for supply chain issues

### 3. Ripple Effect Simulation
- **Model:** Network Graph Analysis (NetworkX)
- **Output:** Impact severity scores across interconnected supply chain nodes
- **Purpose:** Model how disruptions cascade through the supply chain network

### 4. Optimization
- **Approach:** Multi-objective optimization
- **Output:** Optimized plans for routes, supplier diversification, and inventory allocation

---

## 📊 System Architecture

```
IoT / Synthetic Data
        ↓
   ETL Pipeline
        ↓
   Django Backend ←→ AI Service (ARIMA, RF, NetworkX)
        ↓
   REST API
        ↓
   React Frontend (D3.js Dashboard)
        ↓
   Real-Time Alerts & Notifications
```

---

## 📈 Performance Highlights

- ✅ AI models trained in **< 0.2 seconds** on startup
- ✅ Supply chain network: **18 nodes, 13 edges**
- ✅ Dashboard data refresh with **30-second smart caching**
- ✅ Supports **1,000+ disruption scenarios** in simulation
- ✅ REST API response time: **< 2 seconds** for live updates

---

## 🚀 Future Enhancements

- [ ] IoT device integration for real-time sensor data
- [ ] TensorFlow Lite edge inference to reduce cloud latency
- [ ] Neo4j graph database for deeper ripple effect analysis
- [ ] AWS deployment with Kubernetes for horizontal scalability
- [ ] Advanced prescriptive analytics for autonomous decision-making
- [ ] GPS-based alert tracking with shipment location data

---

## 📄 Research Paper

This project is based on the published paper:

> **"AI-Based Framework for Optimizing Ripple Effects in Healthcare Supply Chains"**  
> Yogesh Kumar B, Murugavelrajan D, Prasannaraj S, Surendhiran S  
> *International Journal of Science, Engineering and Management (IJSEM)*  
> Volume 12, Issue 12, December 2025 | ISSN (Online): 2456-1304

---

## 👥 Authors

| Name | Role | Email |
|---|---|---|
| Yogesh Kumar B | Lead Developer & Researcher | yogeshkumarb.ai-ds@srmvallianmai.ac.in |
| Murugavelrajan D | Co-Author | murugavelrajand@gmail.com |
| Prasannaraj S | Co-Author | prasannarajseyalarasan13@gmail.com |
| Surendhiran S | Co-Author | shankar.surendhiran@gmail.com |

---

## 📜 License

This project is for academic and research purposes. Please cite the published paper if you use this work.

---

<p align="center">
  Made with ❤️ at SRM Vallianmai Engineering College, India
</p>
