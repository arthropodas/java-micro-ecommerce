from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import sessionmaker, declarative_base, relationship, Session
from pydantic import BaseModel
from typing import Optional, List
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://cart:cartpass@localhost:3308/cartdb"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class CartItem(Base):
    __tablename__ = "cart_items"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    product_id = Column(Integer, nullable=False)
    product_name = Column(String(255))
    price = Column(Float, nullable=False)
    quantity = Column(Integer, default=1)


class CartItemCreate(BaseModel):
    product_id: int
    product_name: str
    price: float
    quantity: int = 1


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: Optional[str] = None
    price: float
    quantity: int

    class Config:
        from_attributes = True


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_user_id(authorization: Optional[str] = Header(None)) -> int:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization")
    # In a full implementation we would validate JWT and extract user_id here.
    # For simplicity we use a custom header from Gateway or pass user_id in header.
    return 1  # Placeholder; frontend can send X-User-Id after login


# Optional: require X-User-Id header set by gateway after JWT validation
def get_user_id_from_header(x_user_id: Optional[int] = Header(None, alias="X-User-Id")) -> int:
    if x_user_id is not None:
        return x_user_id
    raise HTTPException(status_code=401, detail="X-User-Id required")


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Cart Service", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/cart", response_model=List[CartItemResponse])
def get_cart(
    db: Session = Depends(get_db),
    x_user_id: Optional[int] = Header(None, alias="X-User-Id"),
):
    user_id = x_user_id
    if user_id is None:
        return []
    items = db.query(CartItem).filter(CartItem.user_id == user_id).all()
    return items


@app.post("/cart/items", response_model=CartItemResponse)
def add_to_cart(
    item: CartItemCreate,
    db: Session = Depends(get_db),
    x_user_id: Optional[int] = Header(None, alias="X-User-Id"),
):
    if x_user_id is None:
        raise HTTPException(status_code=401, detail="X-User-Id required")
    existing = db.query(CartItem).filter(
        CartItem.user_id == x_user_id,
        CartItem.product_id == item.product_id,
    ).first()
    if existing:
        existing.quantity += item.quantity
        db.commit()
        db.refresh(existing)
        return existing
    cart_item = CartItem(
        user_id=x_user_id,
        product_id=item.product_id,
        product_name=item.product_name,
        price=item.price,
        quantity=item.quantity,
    )
    db.add(cart_item)
    db.commit()
    db.refresh(cart_item)
    return cart_item


@app.delete("/cart/items/{item_id}")
def remove_from_cart(
    item_id: int,
    db: Session = Depends(get_db),
    x_user_id: Optional[int] = Header(None, alias="X-User-Id"),
):
    if x_user_id is None:
        raise HTTPException(status_code=401, detail="X-User-Id required")
    item = db.query(CartItem).filter(CartItem.id == item_id, CartItem.user_id == x_user_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"ok": True}


@app.get("/health")
def health():
    return {"status": "UP", "service": "cart-service"}
