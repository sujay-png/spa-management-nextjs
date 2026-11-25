export interface ServiceOption {
    duration: number;
    price: number;
}

export interface ServiceItem {
    id: string;
    name: string;
    category: string;
    description: string;
    options: ServiceOption[];
}

export interface SelectedService {
    serviceId: string;
    serviceName: string;
    duration: number;
    price: number;
}

export interface ServiceFormOption {
    duration: string;
    price: string;
}

export interface ServiceFormValues {
    name: string;
    category: string;
    description: string;
    options: ServiceFormOption[];
}