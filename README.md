# AlertFlow

A modern alert management system built with React, FastAPI, and Databricks.

## Features

- Real-time alert monitoring and management
- Interactive dashboard with alert analytics
- Team performance tracking
- Customizable alert views and filters
- Databricks integration for data storage and analytics

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: FastAPI, Python
- **Database**: Databricks PostgreSQL
- **Authentication**: Databricks token-based auth
- **Deployment**: Databricks Apps

## Getting Started

### Prerequisites

- Node.js (v18+)
- Python 3.9+
- Databricks workspace access
- Databricks CLI configured with a valid profile

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/alertflow.git
cd alertflow
```

2. Install frontend dependencies:
```bash
cd frontend
npm install
```

3. Install backend dependencies:
```bash
pip install -r requirements.txt
```

4. Configure Databricks connection:
```bash
python setup_databricks.py
```

### Development

1. Start the backend server:
```bash
npm run dev:backend
```

2. Start the frontend development server:
```bash
npm run dev
```

3. Visit `http://localhost:5175` in your browser

### Deployment

1. Build the frontend:
```bash
./build.sh
```

2. Deploy to Databricks:
```bash
./sync-to-databricks.sh
```

## Configuration

Create a `.env` file in the root directory with:

```env
DATABRICKS_HOST=your-workspace.cloud.databricks.com
DATABRICKS_TOKEN=your-token
DATABRICKS_INSTANCE_NAME=your-instance
DATABRICKS_DATABASE=your-database
DATABRICKS_SCHEMA=your-schema
DATABRICKS_TABLE=your-table
DATABRICKS_PROFILE=your-profile
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.