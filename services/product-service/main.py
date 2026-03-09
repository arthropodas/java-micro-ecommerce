from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, Text, or_
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from pydantic import BaseModel
from typing import Optional
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://product:productpass@localhost:3307/productdb"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    price = Column(Float, nullable=False)
    category = Column(String(100))
    image_url = Column(String(500))
    stock = Column(Integer, default=0)


class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: int = 0


class ProductResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    price: float
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: int

    class Config:
        from_attributes = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Product).count() == 0:
            for p in [
                {"name": "Wireless Mouse", "description": "Ergonomic wireless mouse", "price": 29.99, "category": "Electronics", "stock": 50},
                {"name": "USB-C Hub", "description": "7-in-1 USB-C hub", "price": 49.99, "category": "Electronics", "stock": 30},
                {"name": "Desk Lamp", "description": "LED desk lamp with dimmer", "price": 39.99, "category": "Home", "stock": 40},
                {"name": "Notebook Set", "description": "Pack of 3 ruled notebooks", "price": 12.99, "category": "Stationery", "stock": 100},
                {"name": "Backpack", "description": "Laptop backpack 15 inch", "price": 59.99, "category": "Accessories", "stock": 25},
            ]:
                db.add(Product(**p))
            db.commit()
    finally:
        db.close()
    yield
    # shutdown
    pass


app = FastAPI(title="Product Service", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/products", response_model=list[ProductResponse])
def list_products(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    q: Optional[str] = None,
):
    qry = db.query(Product)
    if category:
        qry = qry.filter(Product.category == category)
    if q:
        qry = qry.filter(
            or_(
                Product.name.ilike(f"%{q}%"),
                Product.description.ilike(f"%{q}%"),
            )
        )
    products = qry.offset(skip).limit(limit).all()
    return products


@app.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@app.get("/health")
def health():
    return {"status": "UP", "service": "product-service"}
